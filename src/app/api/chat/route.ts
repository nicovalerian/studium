import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { chat } from '@/lib/ai/service';
import { addOpenings, buildContext, searchWithHistory } from '@/lib/embeddings/search';
import { splitCitedSources } from '@/lib/ai/cited';
import { pickExcerpt } from '@/lib/embeddings/excerpt';
import type { ChatMessage } from '@/lib/ai/types';
import { overQuota } from '@/lib/ai/quota';
import { EMAIL_VERIFICATION_REQUIRED_ERROR_CODE } from '@/lib/auth/access';

/** The saved replies have no SOURCES line, and a model that sees them tends to drop it too. */
const SOURCES_REMINDER = '(End with the SOURCES line.)';

export const maxDuration = 300;

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data, error: userError } = await supabase.auth.getUser();
  const user = data?.user;

  if (userError) {
    console.error('Auth error:', userError);
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!user.email_confirmed_at) {
    return NextResponse.json(
      { error: 'Email verification required', code: EMAIL_VERIFICATION_REQUIRED_ERROR_CODE },
      { status: 403 }
    );
  }

  let body: { class_id?: string; message?: string };
  const requestId = crypto.randomUUID();
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { class_id, message } = body;

  if (!class_id) {
    return NextResponse.json({ error: 'class_id is required' }, { status: 400 });
  }

  if (!message || typeof message !== 'string') {
    return NextResponse.json({ error: 'message is required' }, { status: 400 });
  }

  if (message.length > 5000) {
    return NextResponse.json({ error: 'Message must be 5000 characters or less' }, { status: 400 });
  }

  try {
    const { data: classData, error: classError } = await supabase
      .from('classes')
      .select('id')
      .eq('id', class_id)
      .eq('user_id', user.id)
      .single();

    if (classError || !classData) {
      if (classError) {
        console.error('Chat class fetch error:', {
          requestId,
          classId: class_id,
          userId: user.id,
          error: classError,
        });
      }
      return NextResponse.json({ error: 'Class not found' }, { status: 404 });
    }

    const limited = await overQuota(supabase, 'chat');
    if (limited) return limited;

    const { data: historyRaw, error: historyError } = await supabase
      .from('messages')
      .select('role, content')
      .eq('class_id', class_id)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);

    if (historyError) {
      console.error('History fetch error:', {
        requestId,
        classId: class_id,
        userId: user.id,
        error: historyError,
      });
      return NextResponse.json({ error: 'Failed to load chat history.' }, { status: 500 });
    }

    const history: ChatMessage[] = (historyRaw || []).reverse().map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    const [{ chunks, query }, { data: documents, error: documentsError }] = await Promise.all([
      searchWithHistory(supabase, class_id, message, history),
      supabase
        .from('documents')
        .select('id, display_name, filename, content')
        .eq('class_id', class_id)
        .eq('user_id', user.id)
        .eq('embedding_status', 'completed')
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    if (documentsError) {
      console.error('Document fetch error:', {
        requestId,
        classId: class_id,
        userId: user.id,
        error: documentsError,
      });
    }

    const { context: passages, used } = buildContext(addOpenings(chunks, documents ?? []));
    const names = (documents ?? []).map((doc) => doc.display_name || doc.filename);
    const context = passages && `[Files in this class: ${names.join('; ')}]\n\n${passages}`;

    let aiResponse;
    try {
      aiResponse = await chat({ context, history, message: `${message}\n\n${SOURCES_REMINDER}` });
    } catch (error) {
      console.error('AI chat error:', {
        requestId,
        classId: class_id,
        userId: user.id,
        error,
      });
      return NextResponse.json(
        { error: 'AI service unavailable. Please check your API configuration.' },
        { status: 503 }
      );
    }

    if (aiResponse.rateLimited) {
      return NextResponse.json(
        {
          error: 'rate_limited',
          retry_after: aiResponse.retryAfter,
          provider: aiResponse.provider,
        },
        { status: 429 }
      );
    }

    const { content: answer, cited } = splitCitedSources(aiResponse.content);
    if (!answer) {
      return NextResponse.json({ error: 'The assistant sent an empty answer.' }, { status: 503 });
    }

    // The question is saved only once there is an answer to save with it, so a failed or
    // rate-limited send leaves nothing behind and "Try again" does not store it twice.
    const { error: userMessageError } = await supabase
      .from('messages')
      .insert({ class_id, user_id: user.id, role: 'user', content: message });

    if (userMessageError) {
      console.error('User message insert error:', {
        requestId,
        classId: class_id,
        userId: user.id,
        error: userMessageError,
      });
      return NextResponse.json({ error: 'Failed to save user message.' }, { status: 500 });
    }

    // Only the passages the answer relied on, so an off-topic question shows none. If the model
    // didn't say, the two best matches.
    const quoted = cited ? used.filter((_, index) => cited.includes(index + 1)) : chunks.slice(0, 2);
    const sources = quoted.map((c) => ({
      document_id: c.document_id,
      document_name: c.document_name,
      chunk_preview: pickExcerpt(c.content, `${message} ${query}`, answer),
    }));

    const saveAssistant = (withSources: boolean) =>
      supabase
        .from('messages')
        .insert({
          class_id,
          user_id: user.id,
          role: 'assistant',
          content: answer,
          ...(withSources ? { sources } : {}),
        })
        .select('id')
        .single();

    let { data: assistantMsg, error: assistantError } = await saveAssistant(true);
    // A database that predates the sources column still saves the reply, without its sources.
    if (assistantError && /sources/.test(assistantError.message ?? '')) {
      ({ data: assistantMsg, error: assistantError } = await saveAssistant(false));
    }

    if (assistantError) {
      console.error('Assistant message insert error:', {
        requestId,
        classId: class_id,
        userId: user.id,
        error: assistantError,
      });
      return NextResponse.json({ error: 'Failed to save assistant message.' }, { status: 500 });
    }

    return NextResponse.json({
      message_id: assistantMsg?.id,
      content: answer,
      sources,
    });
  } catch (error) {
    console.error('Chat route error:', {
      requestId,
      classId: class_id,
      userId: user?.id,
      error,
    });
    return NextResponse.json({ error: 'Failed to process chat message.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data, error: userError } = await supabase.auth.getUser();
  const user = data?.user;

  if (userError || !user) {
    if (userError) {
      console.error('Auth error:', userError);
    }
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!user.email_confirmed_at) {
    return NextResponse.json(
      { error: 'Email verification required', code: EMAIL_VERIFICATION_REQUIRED_ERROR_CODE },
      { status: 403 }
    );
  }

  let body: { class_id?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { class_id } = body;

  if (!class_id) {
    return NextResponse.json({ error: 'class_id is required' }, { status: 400 });
  }

  const requestId = crypto.randomUUID();

  const { data: classData, error: classError } = await supabase
    .from('classes')
    .select('id')
    .eq('id', class_id)
    .eq('user_id', user.id)
    .single();

  if (classError || !classData) {
    if (classError) {
      console.error('Chat clear class fetch error:', {
        requestId,
        classId: class_id,
        userId: user.id,
        error: classError,
      });
    }
    return NextResponse.json({ error: 'Class not found' }, { status: 404 });
  }

  const { error: deleteError, count } = await supabase
    .from('messages')
    .delete({ count: 'exact' })
    .eq('class_id', class_id)
    .eq('user_id', user.id);

  if (deleteError) {
    console.error('Chat clear delete error:', {
      requestId,
      classId: class_id,
      userId: user.id,
      error: deleteError,
    });
    return NextResponse.json({ error: 'Failed to clear chat history.' }, { status: 500 });
  }

  return NextResponse.json({ cleared: count ?? 0 });
}
