import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { extractText } from '@/lib/file-processing';
import { getFileType, storagePath, MAX_FILE_SIZE } from '@/lib/file-processing/limits';
import { generateDocumentEmbeddings } from '@/lib/embeddings/generate';
import { overQuota } from '@/lib/ai/quota';
import { EMAIL_VERIFICATION_REQUIRED_ERROR_CODE } from '@/lib/auth/access';

/** Reading and embedding a long file takes a while. */
export const maxDuration = 300;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * The browser has already put the file in storage (hosts cap the size of a request body), so
 * this only gets its id and name.
 */
export async function POST(request: Request) {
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
  const documentId = body?.document_id;
  const classId = body?.class_id;
  const filename = body?.filename;
  const mimeType = body?.type;

  if (typeof documentId !== 'string' || !UUID.test(documentId)) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }

  if (typeof classId !== 'string' || !classId) {
    return NextResponse.json({ error: 'No class_id provided' }, { status: 400 });
  }

  const fileType = typeof mimeType === 'string' ? getFileType(mimeType) : null;
  if (!fileType || typeof filename !== 'string' || !filename) {
    return NextResponse.json(
      { error: 'Invalid file type. Only PDF and DOCX files are allowed.' },
      { status: 400 }
    );
  }

  // The path is built here from the session, so nobody can point it at another user's file.
  const filePath = storagePath(user.id, documentId, fileType);
  const bucket = supabase.storage.from('documents');

  const limited = await overQuota(supabase, 'embed');
  if (limited) {
    await bucket.remove([filePath]);
    return limited;
  }

  const { data: file, error: downloadError } = await bucket.download(filePath);

  if (downloadError || !file) {
    console.error('Storage download error:', downloadError);
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
  }

  if (file.size > MAX_FILE_SIZE) {
    await bucket.remove([filePath]);
    return NextResponse.json({ error: 'File too large. Maximum size is 10MB.' }, { status: 400 });
  }

  let extractedText: string;
  let wasTruncated = false;

  try {
    const result = await extractText(await file.arrayBuffer(), fileType);
    extractedText = result.text;
    wasTruncated = result.wasTruncated;
  } catch (error) {
    await bucket.remove([filePath]);
    const message =
      error instanceof Error
        ? error.message
        : 'Could not read this file. It may be corrupted or password-protected.';
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const { error: insertError } = await supabase.from('documents').insert({
    id: documentId,
    class_id: classId,
    user_id: user.id,
    filename: filename.slice(0, 255),
    file_path: filePath,
    file_size: file.size,
    content: extractedText,
    embedding_status: 'pending',
  });

  if (insertError) {
    console.error('Document insert error:', insertError);
    await bucket.remove([filePath]);
    return NextResponse.json({ error: 'Failed to save document' }, { status: 500 });
  }
  try {
    const embeddingResult = await generateDocumentEmbeddings(supabase, documentId, extractedText);

    return NextResponse.json({
      document_id: documentId,
      embedding_status: embeddingResult.embedding_status,
      error_message: embeddingResult.error_message,
      was_truncated: wasTruncated,
    });
  } catch (error) {
    console.error('Embedding generation error:', error);
    return NextResponse.json({ error: 'Failed to process document embeddings' }, { status: 500 });
  }
}
