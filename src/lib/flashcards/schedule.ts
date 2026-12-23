/** Spaced repetition: a card you had comes back after a longer gap each time, a missed one starts over. */
export type Mark = 'got' | 'missed';

export interface ReviewState {
  /** Null or missing until the first review. */
  due_at?: string | null;
  interval_days?: number;
  reviews?: number;
  lapses?: number;
}

export const INTERVALS = [1, 3, 7, 16, 35, 90];

const HOUR = 60 * 60 * 1000;
// Due a little early, so a card studied one evening is ready the next afternoon.
const HEAD_START = 8 * HOUR;

export function isDue(card: ReviewState, now = new Date()) {
  return !card.due_at || new Date(card.due_at).getTime() <= now.getTime();
}

export function schedule(card: ReviewState, mark: Mark, now = new Date()): Required<ReviewState> {
  const interval = card.interval_days ?? 0;
  const reviews = (card.reviews ?? 0) + 1;
  const lapses = card.lapses ?? 0;

  if (mark === 'missed') {
    return {
      due_at: now.toISOString(),
      interval_days: 0,
      reviews,
      lapses: interval > 0 ? lapses + 1 : lapses,
    };
  }

  // Knowing a card before it is due says little about remembering it later, so its date stays.
  if (card.due_at && !isDue(card, now)) {
    return { due_at: card.due_at, interval_days: interval, reviews, lapses };
  }

  const next = INTERVALS.find((days) => days > interval) ?? INTERVALS[INTERVALS.length - 1];
  return {
    due_at: new Date(now.getTime() + next * 24 * HOUR - HEAD_START).toISOString(),
    interval_days: next,
    reviews,
    lapses,
  };
}

/** "tomorrow", "in 3 days": when a date comes round, counted in whole days. */
export function whenText(dueAt: string, now = new Date()) {
  const days = Math.max(
    1,
    Math.round((new Date(dueAt).getTime() + HEAD_START - now.getTime()) / (24 * HOUR))
  );
  return days === 1 ? 'tomorrow' : `in ${days} days`;
}

/** The earliest date still to come, or null when there is none. */
export function nextDue(cards: ReviewState[], now = new Date()) {
  const dates = cards.filter((card) => !isDue(card, now)).map((card) => card.due_at as string);
  return dates.length > 0 ? dates.reduce((a, b) => (new Date(a) < new Date(b) ? a : b)) : null;
}
