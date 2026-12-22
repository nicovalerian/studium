import { SupabaseClient } from '@supabase/supabase-js';
import { chat } from '../ai/service';
import { generateEmbedding } from './huggingface';
import type { ChatMessage, DocumentChunk } from '../ai/types';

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

/** A file uploaded twice would otherwise fill the results with each passage twice. */
function withoutRepeats(chunks: DocumentChunk[]): DocumentChunk[] {
  const seen = new Set<string>();
  return chunks.filter(({ content }) => !seen.has(content) && seen.add(content));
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
          maxCount * 2
        );

        if (chunks.length > 0) {
          return withoutRepeats(chunks).slice(0, maxCount);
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

const SHORT_QUESTION = 80;
/** Below this the best passage is usually about something else. */
const WEAK_MATCH = 0.5;
const REWRITE_EXTRA = 3;

const REWRITE_PROMPT = `You turn a student's message into a search query for their lecture files.
Write one line: the question on its own terms, in the language the excerpts are written in. Translate it if needed, and put in the topic it refers back to ("why is that?" needs the topic from the last question).
Keep names and technical terms. Do not answer it. Reply with the query only.`;

/** The message as a standalone query in the files' language, or null if that didn't work. */
async function rewriteQuery(
  message: string,
  previous: string | undefined,
  excerpts: DocumentChunk[]
): Promise<string | null> {
  try {
    const reply = await chat({
      context: '',
      history: [],
      system: REWRITE_PROMPT,
      message: [
        `Excerpts:\n${excerpts.map((c) => c.content.trim().slice(0, 200)).join('\n')}`,
        previous && `Last question: ${previous.slice(0, 500)}`,
        `Message: ${message.slice(0, 1000)}`,
      ]
        .filter(Boolean)
        .join('\n\n'),
    });
    return reply.rateLimited ? null : reply.content.trim().slice(0, 500) || null;
  } catch (error) {
    console.error('Query rewrite failed:', error);
    return null;
  }
}

/**
 * Passages for the question. When the match is weak or the question is a short follow-up, it also
 * searches with a rewritten query: the embedding model mostly knows English, so an Indonesian
 * question misses English notes, and "why is that?" says nothing about the topic by itself.
 */
export async function searchWithHistory(
  supabase: SupabaseClient,
  classId: string,
  message: string,
  history: ChatMessage[]
): Promise<{ chunks: DocumentChunk[]; query: string }> {
  const direct = await searchSimilarChunks(supabase, classId, message);
  const previous = history.filter((m) => m.role === 'user').at(-1)?.content;
  const isFollowUp = Boolean(previous) && message.length < SHORT_QUESTION;
  const isWeak = (direct[0]?.similarity ?? 0) < WEAK_MATCH;
  if (direct.length === 0 || !(isFollowUp || isWeak)) return { chunks: direct, query: message };

  const query = await rewriteQuery(message, previous, direct.slice(0, 3));
  if (!query) return { chunks: direct, query: message };

  const found = await searchSimilarChunks(supabase, classId, query);
  const extra = found.filter((c) => !direct.some((d) => d.id === c.id)).slice(0, REWRITE_EXTRA);
  return { chunks: withoutRepeats([...direct, ...extra]).sort((a, b) => b.similarity - a.similarity), query };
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
