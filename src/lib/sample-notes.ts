import type { Marker } from '@/lib/markers';

/**
 * Two lecture pages written for the demo, with questions answered from them in advance. The landing
 * page and the workspace people can try without an account both use them, so no model is called.
 */
export type SampleSheet = {
  id: 'six' | 'five';
  title: string;
  marker: Marker;
  paragraphs: { id: string; text: string }[][];
};

export const SHEETS: SampleSheet[] = [
  {
    id: 'six',
    title: 'Lecture 6: Working memory',
    marker: 'yellow',
    paragraphs: [
      [
        {
          id: 'model',
          text: 'Baddeley and Hitch (1974) replaced the single short-term store with a model made of parts.',
        },
      ],
      [
        { id: 'loop', text: 'The phonological loop holds speech-based information.' },
        {
          id: 'rehearsal',
          text: 'It pairs a short-lived store with a rehearsal process that repeats items under the breath.',
        },
      ],
      [
        {
          id: 'suppression',
          text: 'When people repeat “the, the, the” while learning a list, rehearsal is blocked and recall of the words drops.',
        },
        { id: 'spatial', text: 'Tracking a moving spot of light is barely affected.' },
      ],
      [
        {
          id: 'sketchpad',
          text: 'The visuospatial sketchpad does the same job for images and positions, such as the layout of a room.',
        },
      ],
      [
        {
          id: 'executive',
          text: 'The central executive directs attention and shares it between the other parts. It stores nothing itself.',
        },
      ],
      [
        {
          id: 'buffer',
          text: 'In 2000 Baddeley added the episodic buffer, which links the parts with long-term memory.',
        },
      ],
    ],
  },
  {
    id: 'five',
    title: 'Lecture 5: Short-term memory',
    marker: 'pink',
    paragraphs: [
      [
        {
          id: 'miller',
          text: 'Miller (1956) put the span of short-term memory at about seven items, plus or minus two.',
        },
      ],
      [
        {
          id: 'peterson',
          text: 'Peterson and Peterson (1959) found that without rehearsal, three-letter strings are mostly gone within 18 seconds.',
        },
      ],
      [
        {
          id: 'chunking',
          text: 'Chunking stretches the span. FBI, CIA, BBC is three items to remember, not nine letters.',
        },
      ],
      [{ id: 'cowan', text: 'Cowan (2001) argued that the real limit is nearer four chunks.' }],
      [
        {
          id: 'conrad',
          text: 'Errors follow sound more than sight: people swap B for V far more often than B for R (Conrad, 1964).',
        },
      ],
    ],
  },
];

export const QUESTIONS: {
  ask: string;
  answer: string;
  marks: string[];
  sheet?: SampleSheet['id'];
}[] = [
  {
    ask: 'What does the central executive do?',
    answer:
      'It directs attention and splits it between the other parts of working memory. It doesn’t store anything.',
    marks: ['executive'],
    sheet: 'six',
  },
  {
    ask: 'Why does saying “the, the, the” hurt recall?',
    answer:
      'It blocks rehearsal, which is how the loop keeps words alive. Spatial tasks don’t use the loop, so they barely suffer.',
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

export const CARDS = [
  {
    id: 'c1',
    front: 'Which part of working memory stores nothing?',
    back: 'The central executive. It directs attention.',
  },
  {
    id: 'c2',
    front: 'What does repeating “the, the, the” block?',
    back: 'Rehearsal, so words are harder to recall.',
  },
  { id: 'c3', front: 'Which part was added in 2000?', back: 'The episodic buffer.' },
  { id: 'c4', front: 'What is Cowan’s limit?', back: 'Nearer four chunks than seven items.' },
];

export const SAMPLE_DOCUMENTS = SHEETS.map((sheet, index) => ({
  id: sheet.id,
  filename: `${sheet.title}.pdf`,
  display_name: sheet.title,
  embedding_status: 'completed' as const,
  created_at: `2026-12-0${2 - index}T09:00:00Z`,
}));

/** A sample question and its answer, in the shape the chat shows, or null for anything else. */
export function sampleReply(ask: string) {
  const question = QUESTIONS.find((item) => item.ask === ask);
  if (!question) return null;
  const sheet = SHEETS.find((item) => item.id === question.sheet);
  const passage = sheet?.paragraphs
    .flat()
    .filter((item) => question.marks.includes(item.id))
    .map((item) => item.text)
    .join(' ');
  return {
    role: 'assistant' as const,
    content: question.answer,
    sources:
      sheet && passage
        ? [{ document_id: sheet.id, document_name: sheet.title, chunk_preview: passage }]
        : [],
  };
}
