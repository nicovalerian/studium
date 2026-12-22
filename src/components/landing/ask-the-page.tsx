'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { markerColor, type Marker } from '@/lib/markers';

type Passage = { id: string; text: string };
type Sheet = { id: 'six' | 'five'; title: string; marker: Marker; paragraphs: Passage[][] };

const SHEETS: Sheet[] = [
  {
    id: 'six',
    title: 'Lecture 6: Working memory',
    marker: 'yellow',
    paragraphs: [
      [{ id: 'model', text: 'Baddeley and Hitch (1974) replaced the single short-term store with a model made of parts.' }],
      [
        { id: 'loop', text: 'The phonological loop holds speech-based information.' },
        { id: 'rehearsal', text: 'It pairs a short-lived store with a rehearsal process that repeats items under the breath.' },
      ],
      [
        { id: 'suppression', text: 'When people repeat “the, the, the” while learning a list, rehearsal is blocked and recall of the words drops.' },
        { id: 'spatial', text: 'Tracking a moving spot of light is barely affected.' },
      ],
      [{ id: 'sketchpad', text: 'The visuospatial sketchpad does the same job for images and positions, such as the layout of a room.' }],
      [{ id: 'executive', text: 'The central executive directs attention and shares it between the other parts. It stores nothing itself.' }],
      [{ id: 'buffer', text: 'In 2000 Baddeley added the episodic buffer, which links the parts with long-term memory.' }],
    ],
  },
  {
    id: 'five',
    title: 'Lecture 5: Short-term memory',
    marker: 'pink',
    paragraphs: [
      [{ id: 'miller', text: 'Miller (1956) put the span of short-term memory at about seven items, plus or minus two.' }],
      [{ id: 'peterson', text: 'Peterson and Peterson (1959) found that without rehearsal, three-letter strings are mostly gone within 18 seconds.' }],
      [{ id: 'chunking', text: 'Chunking stretches the span. FBI, CIA, BBC is three items to remember, not nine letters.' }],
      [{ id: 'cowan', text: 'Cowan (2001) argued that the real limit is nearer four chunks.' }],
      [{ id: 'conrad', text: 'Errors follow sound more than sight: people swap B for V far more often than B for R (Conrad, 1964).' }],
    ],
  },
];

const QUESTIONS: { ask: string; answer: string; marks: string[]; sheet?: Sheet['id'] }[] = [
  {
    ask: 'What does the central executive do?',
    answer: 'It directs attention and splits it between the other parts of working memory. It doesn’t store anything.',
    marks: ['executive'],
    sheet: 'six',
  },
  {
    ask: 'Why does saying “the, the, the” hurt recall?',
    answer: 'It blocks rehearsal, which is how the loop keeps words alive. Spatial tasks don’t use the loop, so they barely suffer.',
    marks: ['rehearsal', 'suppression', 'spatial'],
    sheet: 'six',
  },
  {
    ask: 'How much can you hold at once?',
    answer: 'About seven items by Miller’s count. Nearer four chunks by Cowan’s.',
    marks: ['miller', 'cowan'],
    sheet: 'five',
  },
  { ask: 'When is the exam?', answer: 'These files don’t say.', marks: [] },
];

/** The product in one screen: pick a question and watch the lines that answer it get marked. */
export function AskThePage() {
  const [current, setCurrent] = useState(0);
  const pagesRef = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const question = QUESTIONS[current];
  const front = question.sheet ?? 'six';
  const source = SHEETS.find((sheet) => sheet.id === question.sheet);

  // On a phone the page is a short window, so bring the marked line into it.
  useEffect(() => {
    const pages = pagesRef.current;
    if (!pages || !touched.current) return;
    const sheet = pages.querySelector<HTMLElement>(`[data-sheet="${front}"]`);
    const mark = sheet?.querySelector<HTMLElement>('[data-marked="true"]');
    if (!sheet || !mark || sheet.scrollHeight <= sheet.clientHeight) return;
    sheet.scrollTo({ top: mark.offsetTop - 60, behavior: 'smooth' });
  }, [current, front]);

  return (
    <div className="mx-auto grid max-w-[90rem] gap-x-16 px-5 sm:px-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)]">
      <div className="min-w-0 pb-8 pt-8 lg:pb-20 lg:pt-14">
        <h1 className="font-display text-[clamp(3.5rem,8.2vw,8rem)] font-bold leading-[0.86] tracking-[-0.045em]">
          Where does it say that?
        </h1>
        <p className="mt-6 max-w-[36ch] text-lg leading-[1.45] text-warm-800 sm:text-xl">
          Ask about your course files. Studium answers, then shows you the lines it read.
        </p>

        <ul className="mt-8 max-w-[34rem] border-t-2 border-warm-900" aria-label="Try a question">
          {QUESTIONS.map((item, index) => (
            <li key={item.ask} className="border-b-2 border-warm-900">
              <button
                type="button"
                aria-pressed={index === current}
                onClick={() => {
                  touched.current = true;
                  setCurrent(index);
                }}
                className={cn(
                  'block min-h-12 w-full px-3 py-2.5 text-left text-[17px] font-bold leading-snug transition-colors focus-visible:outline-offset-[-4px]',
                  index === current ? 'bg-warm-900 text-white' : 'text-warm-900 hover:bg-white/60'
                )}
              >
                {item.ask}
              </button>
              {index === current ? (
                <div className="bg-white px-3 pb-4 pt-3" role="status">
                  <p className="text-[17px] leading-[1.5] text-warm-800">{item.answer}</p>
                  <p className="mt-2 text-[15px] text-warm-600">
                    {source ? (
                      <>
                        From{' '}
                        <span
                          className="mark-static font-bold text-warm-900"
                          style={{ '--marker': markerColor(source.marker) } as CSSProperties}
                        >
                          {source.title}
                        </span>
                      </>
                    ) : (
                      'Nothing marked. When your files don’t cover it, it should tell you so.'
                    )}
                  </p>
                </div>
              ) : null}
            </li>
          ))}
        </ul>

        <Link href="/dashboard" className="cta mt-8 hidden lg:inline-flex">
          Start studying
        </Link>
      </div>

      <div ref={pagesRef} className="pages" data-front={front}>
        {SHEETS.map((sheet) => (
          <article key={sheet.id} data-sheet={sheet.id} className="page" aria-label={`${sheet.title}, sample page`}>
            <h2 className="font-serif text-[1.35rem] font-semibold leading-tight tracking-normal sm:text-[1.7rem]">
              {sheet.title}
            </h2>
            <div className="mt-5 space-y-4 font-serif text-[17px] leading-[1.6] text-warm-800 sm:text-[19px]">
              {sheet.paragraphs.map((paragraph) => (
                <p key={paragraph[0].id}>
                  {paragraph.map((passage) => {
                    const order = question.marks.indexOf(passage.id);
                    return (
                      <span key={passage.id}>
                        <span
                          className="mark"
                          data-marked={order >= 0}
                          style={
                            { '--marker': markerColor(sheet.marker), '--order': Math.max(order, 0) } as CSSProperties
                          }
                        >
                          {passage.text}
                        </span>{' '}
                      </span>
                    );
                  })}
                </p>
              ))}
            </div>
          </article>
        ))}
        <p className="page-note">Sample pages, written for this demo.</p>
      </div>

      <Link href="/dashboard" className="cta mb-12 mt-6 w-fit lg:hidden">
        Start studying
      </Link>
    </div>
  );
}
