import { generateMockEmbedding } from '@/lib/ai/providers/mock';
import { sanitizeUnpairedSurrogates } from './unicode';

const OPENROUTER_EMBEDDINGS_URL = 'https://openrouter.ai/api/v1/embeddings';
/** 384 dimensions, which the `document_chunks.embedding` column expects. */
const DEFAULT_MODEL = 'sentence-transformers/all-minilm-l6-v2';

export async function generateEmbedding(text: string): Promise<number[]> {
  if (process.env.MOCK_EXTERNAL_APIS === '1') {
    return generateMockEmbedding();
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('Missing OPENROUTER_API_KEY');
  }

  const response = await fetch(OPENROUTER_EMBEDDINGS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_EMBEDDING_MODEL || DEFAULT_MODEL,
      input: sanitizeUnpairedSurrogates(text),
    }),
  });

  if (!response.ok) {
    throw new Error(`Embedding API error: ${response.status} - ${await response.text()}`);
  }

  const embedding = (await response.json())?.data?.[0]?.embedding;
  if (!Array.isArray(embedding)) {
    throw new Error('Unexpected embedding response format');
  }
  return embedding as number[];
}
