const SOURCES_LINE = /\n*[ \t]*[*_`]*SOURCES[*_`]*\s*:[ \t*_`]*([^\n]*)\s*$/i;

/**
 * The model ends its answer with "SOURCES: 1, 3" or "SOURCES: none" (see prompts.ts). Returns the
 * answer without that line and the passage numbers, or null when the line is missing.
 */
export function splitCitedSources(answer: string): { content: string; cited: number[] | null } {
  const match = answer.match(SOURCES_LINE);
  if (!match) return { content: answer.trim(), cited: null };
  const cited = Array.from(new Set((match[1].match(/\d+/g) ?? []).map(Number)));
  return { content: answer.slice(0, match.index).trim(), cited };
}
