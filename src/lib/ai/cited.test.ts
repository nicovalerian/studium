import { describe, expect, it } from 'vitest';
import { splitCitedSources } from './cited';

describe('splitCitedSources', () => {
  it('reads the numbers and removes the line', () => {
    expect(splitCitedSources('The answer.\n\nSOURCES: 3, 1, 3')).toEqual({ content: 'The answer.', cited: [3, 1] });
    expect(splitCitedSources('The answer.\n**SOURCES:** [2]')).toEqual({ content: 'The answer.', cited: [2] });
  });

  it('reads none as no sources', () => {
    expect(splitCitedSources('Not in your files.\nSOURCES: none')).toEqual({ content: 'Not in your files.', cited: [] });
  });

  it('leaves an answer without the line alone', () => {
    expect(splitCitedSources('Good sources: books.\nRead more.')).toEqual({
      content: 'Good sources: books.\nRead more.',
      cited: null,
    });
  });
});
