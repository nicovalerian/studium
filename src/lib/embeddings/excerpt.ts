const MAX_EXCERPT_CHARS = 320;

const SENTENCE_END = /[.!?。！？]["'”’)]*(?:\[\d+\])*\s*(?=[\p{Lu}\p{Lo}\d"“'‘(])/gu;

const STOP_WORDS = new Set(
  'about after also been before being between both could does each from have into more most only other over same some such than that their them then there these they this those through very what when where which while will with would your'.split(
    ' '
  )
);

/** Word stems of four letters or more, so "stores" and "stored" count as the same word. */
function keywords(text: string): Set<string> {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  // Scripts without spaces give few, long "words"; keep short ones there too.
  return new Set(
    words.filter((word) => (word.length > 3 || /[^\x00-\u024f]/.test(word)) && !STOP_WORDS.has(word)).map((word) => word.slice(0, 6))
  );
}

/**
 * The part of a passage that best matches the question and its answer: whole sentences where they
 * fit, with an ellipsis where text was left out.
 */
export function pickExcerpt(passage: string, question: string, answer: string): string {
  const text = passage.replace(/\s+/g, ' ').trim();
  if (text.length <= MAX_EXCERPT_CHARS) return text;

  const asked = keywords(question);
  const answered = keywords(answer);
  // A sentence starts after an end mark, any [12] citation, and a capital, digit or quote ("e.g. it" doesn't).
  const starts: number[] = [];
  for (const match of Array.from(text.matchAll(SENTENCE_END))) {
    starts.push(match.index! + match[0].length);
  }
  // A passage often begins mid-sentence; use its first words only if they are a sentence start.
  if (/^[\p{Lu}\p{Lo}]/u.test(text) || starts.length === 0) starts.unshift(0);

  let best = { start: starts[0], end: starts[0] + MAX_EXCERPT_CHARS, score: -1 };
  for (const start of starts) {
    let end = start;
    for (const next of [...starts, text.length]) {
      if (next > start && next - start <= MAX_EXCERPT_CHARS) end = Math.max(end, next);
    }
    if (end === start) end = Math.min(text.length, start + MAX_EXCERPT_CHARS);
    let score = 0;
    for (const word of Array.from(keywords(text.slice(start, end)))) {
      if (asked.has(word)) score += 2;
      if (answered.has(word)) score += 1;
    }
    if (score > best.score) best = { start, end, score };
  }

  let excerpt = text.slice(best.start, best.end).trim();
  if (best.end < text.length && !/[.!?。！？]["'”’)\]]*$/.test(excerpt)) {
    excerpt = `${excerpt.replace(/\s+\S*$/, '')}…`;
  }
  return excerpt;
}
