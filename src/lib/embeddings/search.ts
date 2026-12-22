import { SupabaseClient } from '@supabase/supabase-js';
import { generateEmbedding } from './huggingface';
import type { DocumentChunk } from '../ai/types';

/** Room for five passages, including the 2,000-character ones stored by earlier versions. */
const MAX_CONTEXT_LENGTH = 12000;
const FALLBACK_THRESHOLDS = [0.55, 0.4, 0.2, 0];

async function matchChunks(
  supabase: SupabaseClient,
  queryEmbedding: number[],
  classId: string,
  threshold: number,
  maxCount: number
): Promise<DocumentChunk[]> {
  const { data, error } = await supabase.rpc('match_document_chunks', {
    query_embedding: queryEmbedding,
    match_threshold: threshold,
    match_count: maxCount,
    filter_class_id: classId,
  });

  if (error) {
    throw new Error(error.message);
  }

  return (data || []) as DocumentChunk[];
}

export async function searchSimilarChunks(
  supabase: SupabaseClient,
  classId: string,
  query: string,
  threshold: number = 0.7,
  maxCount: number = 5
): Promise<DocumentChunk[]> {
  try {
    const queryEmbedding = await generateEmbedding(query);
    const candidateThresholds = Array.from(new Set([threshold, ...FALLBACK_THRESHOLDS])).sort(
      (a, b) => b - a
    );

    for (const candidateThreshold of candidateThresholds) {
      try {
        const chunks = await matchChunks(
          supabase,
          queryEmbedding,
          classId,
          candidateThreshold,
          maxCount
        );

        if (chunks.length > 0) {
          return chunks;
        }
      } catch (error) {
        console.error('Error searching chunks:', {
          classId,
          threshold: candidateThreshold,
          error,
        });
      }
    }

    return [];
  } catch (error) {
    console.error('Failed to generate query embedding:', error);
    return [];
  }
}

const MAX_OPENINGS = 4;
const OPENING_CHARS = 1500;

/**
 * The start of each ready file, unless the search already returned it, so "compare my files" or
 * "summarise my notes" reaches all of them and says what each is about. The list is newest first.
 */
export function addOpenings(
  chunks: DocumentChunk[],
  documents: { id: string; filename: string; display_name: string | null; content: string | null }[]
): DocumentChunk[] {
  const openings = documents
    .filter((doc) => {
      const start = doc.content?.trim().slice(0, 200);
      return (
        start && !chunks.some((c) => c.document_id === doc.id && c.content.trim().startsWith(start))
      );
    })
    .slice(0, MAX_OPENINGS)
    .map((doc) => ({
      id: `opening-${doc.id}`,
      document_id: doc.id,
      document_name: doc.display_name || doc.filename,
      content: doc.content!.slice(0, OPENING_CHARS),
      similarity: 0,
    }));
  return [...chunks, ...openings];
}

/** The text sent to the model, and the passages that fitted: only those may be shown as sources. */
export function buildContext(chunks: DocumentChunk[]): { context: string; used: DocumentChunk[] } {
  const used: DocumentChunk[] = [];
  let context = '';

  for (const chunk of chunks) {
    const sourceLabel = chunk.document_name?.trim() || 'Uploaded document';
    const block = `[Passage ${used.length + 1}, from ${sourceLabel}]\n${chunk.content.trim()}\n\n`;
    if (context.length + block.length > MAX_CONTEXT_LENGTH) continue;
    context += block;
    used.push(chunk);
  }

  return { context: context.trim(), used };
}
