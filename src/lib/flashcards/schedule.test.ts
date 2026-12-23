import { describe, expect, it } from 'vitest';
import { INTERVALS, isDue, nextDue, schedule, whenText, type ReviewState } from './schedule';

const start = new Date('2026-12-01T20:00:00Z');
const later = (days: number, from = start) => new Date(from.getTime() + days * 86_400_000);

describe('flashcard schedule', () => {
  it('treats a new card as due', () => {
    expect(isDue({}, start)).toBe(true);
    expect(isDue({ due_at: null }, start)).toBe(true);
  });

  it('waits longer each time a due card is known, up to the last step', () => {
    let card: ReviewState = {};
    let now = start;
    const gaps: number[] = [];
    for (let i = 0; i < INTERVALS.length + 2; i += 1) {
      const next = schedule(card, 'got', now);
      gaps.push(next.interval_days);
      card = next;
      now = later(next.interval_days, now);
    }
    expect(gaps).toEqual([...INTERVALS, 90, 90]);
  });

  it('has a card studied in the evening ready the next afternoon', () => {
    const card = schedule({}, 'got', start);
    expect(isDue(card, new Date('2026-12-02T11:00:00Z'))).toBe(false);
    expect(isDue(card, new Date('2026-12-02T13:00:00Z'))).toBe(true);
  });

  it('starts a missed card over and counts the lapse once', () => {
    const known = { due_at: start.toISOString(), interval_days: 16, reviews: 4, lapses: 0 };
    const missed = schedule(known, 'missed', start);
    expect(missed).toMatchObject({ interval_days: 0, reviews: 5, lapses: 1 });
    expect(isDue(missed, start)).toBe(true);
    expect(schedule(missed, 'missed', start).lapses).toBe(1);
    expect(schedule(missed, 'got', start).interval_days).toBe(1);
  });

  it('keeps the date when a card is known before it is due', () => {
    const card = schedule({}, 'got', start);
    const early = schedule(card, 'got', later(0.1));
    expect(early.due_at).toBe(card.due_at);
    expect(early.interval_days).toBe(1);
  });

  it('says when the next card comes back', () => {
    const one = schedule({}, 'got', start);
    const three = schedule({ interval_days: 1 }, 'got', start);
    expect(whenText(one.due_at as string, start)).toBe('tomorrow');
    expect(whenText(three.due_at as string, start)).toBe('in 3 days');
    expect(nextDue([three, one, {}], start)).toBe(one.due_at);
    expect(nextDue([{}], start)).toBeNull();
  });
});
