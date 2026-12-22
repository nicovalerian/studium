import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { chat } from '../ai/service';
import { generateEmbedding } from './huggingface';
import { searchWithHistory } from './search';

vi.mock('../ai/service', () => ({ chat: vi.fn() }));
vi.mock('./huggingface', () => ({ generateEmbedding: vi.fn() }));

const chunk = (id: string, similarity: number) => ({
  id,
  document_id: 'd',
  document_name: 'Doc',
  content: `text ${id}`,
  similarity,
});

/** Each search returns the next list. */
function database(...results: ReturnType<typeof chunk>[][]) {
  const rpc = vi.fn();
  results.forEach((data) => rpc.mockResolvedValueOnce({ data, error: null }));
  return { rpc } as unknown as SupabaseClient;
}

describe('searchWithHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(generateEmbedding).mockResolvedValue([0]);
  });

  it('asks no model when the question matches well', async () => {
    const result = await searchWithHistory(database([chunk('a', 0.8)]), 'c', 'What is RuBisCO?', []);
    expect(result.chunks.map((c) => c.id)).toEqual(['a']);
    expect(chat).not.toHaveBeenCalled();
  });

  it('searches again in the language of the files when the match is weak', async () => {
    vi.mocked(chat).mockResolvedValue({ content: 'Explain the Calvin cycle', rateLimited: false });
    const db = database([chunk('a', 0.3), chunk('b', 0.2), chunk('c', 0.1)], [chunk('x', 0.8), chunk('a', 0.7)]);
    const result = await searchWithHistory(db, 'c', 'Jelaskan siklus Calvin', []);
    expect(result.chunks.map((c) => c.id)).toEqual(['x', 'a', 'b', 'c']);
    expect(generateEmbedding).toHaveBeenLastCalledWith('Explain the Calvin cycle');
  });

  it('returns a passage once when its file was uploaded twice', async () => {
    const twice = [chunk('a', 0.8), { ...chunk('a', 0.8), id: 'copy' }, chunk('b', 0.7)];
    const result = await searchWithHistory(database(twice), 'c', 'What is RuBisCO?', []);
    expect(result.chunks.map((c) => c.id)).toEqual(['a', 'b']);
  });

  it('keeps the first results when the rewrite fails', async () => {
    vi.mocked(chat).mockRejectedValue(new Error('down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const history = [{ role: 'user' as const, content: 'What is photorespiration?' }];
    const result = await searchWithHistory(database([chunk('a', 0.9)]), 'c', 'Why?', history);
    expect(chat).toHaveBeenCalledOnce();
    expect(result.chunks.map((c) => c.id)).toEqual(['a']);
  });
});
