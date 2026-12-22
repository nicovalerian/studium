import type { SupabaseClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { waitText } from './wait-text';

/** What each kind covers is set, with its limits, in take_ai_quota() in supabase/schema.sql. */
export type QuotaKind = 'chat' | 'flashcards' | 'embed';

const WHAT: Record<QuotaKind, string> = {
  chat: 'questions',
  flashcards: 'flashcard sets',
  embed: 'uploads',
};

/**
 * Counts one use of a model for the signed-in user. Returns the response to send when they, or
 * the app as a whole, are over the limit. If the count can't be read the request is refused: a
 * broken counter must not leave the paid API open.
 */
export async function overQuota(
  supabase: SupabaseClient,
  kind: QuotaKind
): Promise<NextResponse | null> {
  const { data: wait, error } = await supabase.rpc('take_ai_quota', { p_kind: kind });

  if (error || typeof wait !== 'number') {
    console.error('AI quota check failed:', { kind, error });
    return NextResponse.json(
      { error: 'Studium could not check your usage limit. Try again in a moment.' },
      { status: 503 }
    );
  }

  if (wait <= 0) return null;

  return NextResponse.json(
    { error: `Too many ${WHAT[kind]} for now. Try again in ${waitText(wait)}.`, retry_after: wait },
    { status: 429, headers: { 'Retry-After': String(wait) } }
  );
}
