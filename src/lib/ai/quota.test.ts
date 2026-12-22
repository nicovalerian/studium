import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { overQuota } from './quota';
import { waitText } from './wait-text';

const client = (result: unknown) =>
  ({ rpc: vi.fn().mockResolvedValue(result) }) as unknown as SupabaseClient;

describe('overQuota', () => {
  it('lets a request through when there is room', async () => {
    expect(await overQuota(client({ data: 0, error: null }), 'chat')).toBeNull();
  });

  it('answers 429 with the wait when over the limit', async () => {
    const res = await overQuota(client({ data: 300, error: null }), 'flashcards');
    expect(res?.status).toBe(429);
    expect(res?.headers.get('Retry-After')).toBe('300');
    expect(await res?.json()).toMatchObject({ retry_after: 300 });
  });

  it('refuses when the count cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await overQuota(client({ data: null, error: { message: 'down' } }), 'embed');
    expect(res?.status).toBe(503);
  });
});

describe('waitText', () => {
  it('rounds up to a readable unit', () => {
    expect(waitText(1)).toBe('1 second');
    expect(waitText(301)).toBe('6 minutes');
    expect(waitText(80000)).toBe('23 hours');
  });
});
