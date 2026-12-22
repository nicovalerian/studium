import type { SupabaseClient } from '@supabase/supabase-js';
import { chunkText } from './chunker';
import { generateEmbedding } from './embed';

/** Passages embedded at once, so a long file doesn't wait on a hundred calls in a row. */
const EMBEDDING_CONCURRENCY = 6;
const STUCK_THRESHOLD_MS = 20 * 60 * 1000;

async function withRetry<T>(
  fn: () => Promise<T>,
  maxAttempts: number = 3,
  baseDelayMs: number = 1000
): Promise<T> {
  let lastError: Error | undefined;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.error(`Attempt ${attempt}/${maxAttempts} failed:`, lastError.message);
      if (attempt < maxAttempts) {
        const delay = baseDelayMs * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError;
}

/** `supabase` is the signed-in user's client: row level security limits it to their documents. */
export async function generateDocumentEmbeddings(
  supabase: SupabaseClient,
  documentId: string,
  content: string
): Promise<{ embedding_status: 'completed' | 'failed' | 'processing'; error_message?: string }> {
  const processingTimestamp = new Date().toISOString();
  const stuckThreshold = new Date(Date.now() - STUCK_THRESHOLD_MS).toISOString();

  // Step 1: Fetch current document state
  const { data: currentDoc, error: currentDocError } = await supabase
    .from('documents')
    .select('embedding_status, processing_started_at')
    .eq('id', documentId)
    .maybeSingle();

  if (currentDocError) {
    console.error('Embedding claim fetch error:', currentDocError);
    await markDocumentFailed(
      supabase,
      documentId,
      `Failed to fetch document for processing: ${currentDocError.message}`
    );
    return {
      embedding_status: 'failed',
      error_message: `Database error: ${currentDocError.message}`,
    };
  }

  if (!currentDoc) {
    return {
      embedding_status: 'failed',
      error_message: 'Document not found for processing',
    };
  }

  const status = currentDoc.embedding_status;
  const processingStartedAt = currentDoc.processing_started_at
    ? new Date(currentDoc.processing_started_at).toISOString()
    : null;

  const canReclaimProcessing =
    status === 'processing' &&
    processingStartedAt &&
    new Date(processingStartedAt).getTime() < new Date(stuckThreshold).getTime();

  // Step 2: Check eligibility before claiming
  if (status !== 'pending' && status !== 'failed' && !canReclaimProcessing) {
    return {
      embedding_status: status === 'completed' ? 'completed' : 'processing',
      error_message:
        status === 'completed'
          ? undefined
          : 'Document is already being processed by another request',
    };
  }

  // Step 3: Claim with simple equality check (no OR filter)
  const { data: claimed, error: claimError } = await supabase
    .from('documents')
    .update({
      embedding_status: 'processing',
      processing_started_at: processingTimestamp,
      updated_at: processingTimestamp,
    })
    .eq('id', documentId)
    .eq('embedding_status', status)
    .select('id')
    .maybeSingle();

  if (claimError) {
    console.error('Embedding claim error:', claimError);
    await markDocumentFailed(
      supabase,
      documentId,
      `Failed to claim document for processing: ${claimError.message}`
    );
    return {
      embedding_status: 'failed',
      error_message: `Database error: ${claimError.message}`,
    };
  }

  if (!claimed) {
    return {
      embedding_status: 'processing',
      error_message: 'Document is already being processed by another request',
    };
  }

  try {
    if (!content || content.trim().length === 0) {
      throw new Error('Document content is empty');
    }

    await supabase
      .from('document_chunks')
      .delete()
      .eq('document_id', documentId)
      .throwOnError();

    const chunks = chunkText(content);
    console.log(`Processing document ${documentId}: ${chunks.length} chunks`);

    if (chunks.length === 0) {
      throw new Error('No chunks generated from document content');
    }

    for (let start = 0; start < chunks.length; start += EMBEDDING_CONCURRENCY) {
      const rows = await Promise.all(
        chunks.slice(start, start + EMBEDDING_CONCURRENCY).map(async (chunk, offset) => ({
          document_id: documentId,
          content: chunk,
          embedding: await withRetry(() => generateEmbedding(chunk), 3, 1000),
          chunk_index: start + offset,
        }))
      );
      await supabase.from('document_chunks').insert(rows).throwOnError();
    }

    await supabase
      .from('documents')
      .update({
        embedding_status: 'completed',
        error_message: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', documentId)
      .throwOnError();

    console.log(`Document ${documentId} embedding completed successfully`);
    return { embedding_status: 'completed' };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error during embedding generation';
    console.error(`Document ${documentId} embedding failed:`, errorMessage);

    await markDocumentFailed(supabase, documentId, errorMessage);

    return { embedding_status: 'failed', error_message: errorMessage };
  }
}

async function markDocumentFailed(
  supabase: SupabaseClient,
  documentId: string,
  errorMessage: string
): Promise<void> {
  try {
    await supabase
      .from('documents')
      .update({
        embedding_status: 'failed',
        error_message: errorMessage,
        updated_at: new Date().toISOString(),
      })
      .eq('id', documentId);
  } catch (updateError) {
    console.error('Failed to update document status to failed:', updateError);
  }
}
