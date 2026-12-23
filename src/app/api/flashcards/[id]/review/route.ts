import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { EMAIL_VERIFICATION_REQUIRED_ERROR_CODE } from '@/lib/auth/access';
import { schedule } from '@/lib/flashcards/schedule';

/** Records how a card went and works out when it is due again. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!user.email_confirmed_at) {
    return NextResponse.json(
      { error: 'Email verification required', code: EMAIL_VERIFICATION_REQUIRED_ERROR_CODE },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const mark = body?.mark;
  if (mark !== 'got' && mark !== 'missed') {
    return NextResponse.json({ error: 'mark must be "got" or "missed"' }, { status: 400 });
  }

  // Row level security limits both queries to the user's own cards.
  const { data: card, error } = await supabase
    .from('flashcards')
    .select('due_at, interval_days, reviews, lapses')
    .eq('id', id)
    .single();

  if (error || !card) {
    return NextResponse.json({ error: 'Flashcard not found' }, { status: 404 });
  }

  const next = schedule(card, mark);
  const { error: updateError } = await supabase.from('flashcards').update(next).eq('id', id);

  if (updateError) {
    console.error('Flashcard review save error:', { flashcardId: id, error: updateError });
    return NextResponse.json({ error: 'Failed to save the review' }, { status: 500 });
  }

  return NextResponse.json(next);
}
