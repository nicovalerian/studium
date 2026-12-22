'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { StudyCard } from '@/components/flashcards/study-card';
import { Button } from '@/components/ui/button';

const CARDS = [
  { id: 'c1', front: 'Which part of working memory stores nothing?', back: 'The central executive. It directs attention.' },
  { id: 'c2', front: 'What does repeating “the, the, the” block?', back: 'Rehearsal, so words are harder to recall.' },
  { id: 'c3', front: 'Which part was added in 2000?', back: 'The episodic buffer.' },
  { id: 'c4', front: 'What is Cowan’s limit?', back: 'Nearer four chunks than seven items.' },
];

/** A real round of review with four sample cards, using the same card the app does. */
export function TryCards() {
  const [queue, setQueue] = useState(CARDS);
  const [at, setAt] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [missed, setMissed] = useState<string[]>([]);
  const boxRef = useRef<HTMLDivElement>(null);
  const card = queue[at];

  // The pressed button goes away with the card, so keep focus in the round for the keyboard.
  const keepFocus = () => requestAnimationFrame(() => boxRef.current?.focus({ preventScroll: true }));

  const mark = (got: boolean) => {
    if (!card) return;
    if (!got) setMissed((ids) => [...ids, card.id]);
    setFlipped(false);
    setAt((index) => index + 1);
    keepFocus();
  };

  const start = (cards: typeof CARDS) => {
    setQueue(cards);
    setAt(0);
    setMissed([]);
    setFlipped(false);
    keepFocus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!card || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === ' ' && event.target === boxRef.current) {
      event.preventDefault();
      setFlipped((value) => !value);
    } else if (flipped && (event.key === '1' || event.key === '2')) {
      event.preventDefault();
      mark(event.key === '2');
    }
  };

  return (
    <div
      ref={boxRef}
      role="group"
      aria-label="Sample flashcards"
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="min-w-0 focus:outline-none"
    >
      {card ? (
        <>
          <p className="mb-3 text-[15px] font-bold tabular-nums" aria-live="polite">
            Card {at + 1} of {queue.length}
          </p>
          <StudyCard key={`${card.id}-${at}`} flashcard={card} isFlipped={flipped} onFlip={() => setFlipped((v) => !v)} />
          <div className="mt-5 flex min-h-12 flex-wrap gap-3">
            {flipped ? (
              <>
                <Button size="xl" variant="outline" onClick={() => mark(false)}>
                  Missed it <kbd>1</kbd>
                </Button>
                <Button size="xl" onClick={() => mark(true)}>
                  Got it <kbd>2</kbd>
                </Button>
              </>
            ) : (
              <Button size="xl" onClick={() => setFlipped(true)}>
                Show answer
              </Button>
            )}
          </div>
        </>
      ) : (
        <div className="flex min-h-[380px] flex-col items-start justify-center border-2 border-warm-900 bg-white p-8 sm:min-h-[400px] sm:p-12" role="status">
          <p className="font-display text-5xl font-bold leading-[0.95] tracking-[-0.035em] sm:text-6xl">
            {queue.length - missed.length} of {queue.length}.
          </p>
          <p className="mt-4 max-w-[34ch] text-lg leading-[1.5]">
            {missed.length > 0
              ? 'Go again with only the ones you missed.'
              : 'Nothing missed. With your own files, the cards come from your own lectures.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {missed.length > 0 ? (
              <Button size="xl" onClick={() => start(queue.filter((item) => missed.includes(item.id)))}>
                Review {missed.length} missed
              </Button>
            ) : null}
            <Button size="xl" variant="outline" onClick={() => start(CARDS)}>
              Start over
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
