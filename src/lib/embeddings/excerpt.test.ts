import { describe, expect, it } from 'vitest';
import { addOpenings, buildContext } from './search';
import { pickExcerpt } from './excerpt';

const filler = 'The course meets on Tuesdays in the large hall and attendance is taken at the door. '.repeat(6);

describe('pickExcerpt', () => {
  it('returns a short passage whole', () => {
    expect(pickExcerpt('One short line.', 'line?', '')).toBe('One short line.');
  });

  it('finds the sentence that answers the question, not the start of the passage', () => {
    const passage = `${filler}The central executive directs attention and stores nothing itself. ${filler}`;
    const excerpt = pickExcerpt(passage, 'What does the central executive do?', 'It directs attention.');
    expect(excerpt).toContain('central executive directs attention');
    expect(excerpt.length).toBeLessThanOrEqual(322);
  });

  it('handles text with no sentence ends', () => {
    const excerpt = pickExcerpt('word '.repeat(300), 'word', 'word');
    expect(excerpt.endsWith('…')).toBe(true);
  });
});

describe('buildContext', () => {
  it('fits ten passages and reports only the ones it sent', () => {
    const chunk = (n: number, size: number) =>
      ({ id: `${n}`, document_id: 'd', document_name: 'Doc', content: 'x'.repeat(size), similarity: 1 }) as never;
    expect(buildContext([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => chunk(n, 1000))).used).toHaveLength(10);
    expect(buildContext([1, 2, 3].map((n) => chunk(n, 9000))).used).toHaveLength(2);
  });
});

describe('addOpenings', () => {
  const doc = (id: string, content: string) => ({ id, filename: `${id}.pdf`, display_name: null, content });

  it('adds the start of each file once', () => {
    const found = [{ id: '1', document_id: 'a', document_name: 'a.pdf', content: 'Start of a.', similarity: 1 }];
    const all = addOpenings(found, [doc('a', 'Start of a.'), doc('b', 'Start of b.'), doc('c', ' ')]);
    expect(all.map((chunk) => chunk.document_id)).toEqual(['a', 'b']);
  });
});
