'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { easeOut } from '@/lib/motion';
import { nextDue, schedule, whenText, type Mark } from '@/lib/flashcards/schedule';
import { Flashcard } from './flashcard-item';
import { StudyCard } from './study-card';
import { ProgressBar } from './progress-bar';
import { ReviewControls } from './review-controls';
import { CompletionScreen } from './completion';

interface FlashcardReviewProps {
  /** The cards in this round. */
  flashcards: Flashcard[];
  /** Where "Back" goes. */
  backHref: string;
  /** Starts a round with every card, for when nothing is due. */
  allHref?: string;
  /** When the next card comes back, for when nothing is due. */
  nextDueAt?: string | null;
  /** The sample cards aren't saved anywhere. */
  isSample?: boolean;
}

/** Keys typed into these elements, or activating them, keep their native behaviour. */
function isInteractiveTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || !!target.closest('input, textarea, select, button, a'))
  );
}

const cardVariants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 40 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -40 }),
};

export function FlashcardReview({
  flashcards,
  backHref,
  allHref,
  nextDueAt,
  isSample = false,
}: FlashcardReviewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [reviewCards, setReviewCards] = useState<Flashcard[]>(flashcards);
  const [isComplete, setIsComplete] = useState(false);
  // How each card went this round, by id. Cards skipped with Next have no mark.
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [unsaved, setUnsaved] = useState(false);

  useEffect(() => {
    setReviewCards(flashcards);
  }, [flashcards]);

  const handleNext = useCallback(() => {
    if (currentIndex < reviewCards.length - 1) {
      setDirection(1);
      setIsFlipped(false);
      setCurrentIndex((prev) => prev + 1);
    } else {
      setIsComplete(true);
    }
  }, [currentIndex, reviewCards.length]);

  const handlePrevious = useCallback(() => {
    if (currentIndex > 0) {
      setDirection(-1);
      setIsFlipped(false);
      setCurrentIndex((prev) => prev - 1);
    }
  }, [currentIndex]);

  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev);
  }, []);

  const handleMark = useCallback(
    (mark: Mark) => {
      const card = reviewCards[currentIndex];
      if (!card) return;
      setMarks((prev) => ({ ...prev, [card.id]: mark }));
      // The server works out the same date; this copy is for the end of the round.
      const next = schedule(card, mark);
      setReviewCards((prev) =>
        prev.map((item) => (item.id === card.id ? { ...item, ...next } : item))
      );
      if (!isSample) {
        fetch(`/api/flashcards/${card.id}/review`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mark }),
          keepalive: true,
        })
          .then((response) => {
            if (!response.ok) throw new Error(`Review not saved: ${response.status}`);
          })
          .catch(() => setUnsaved(true));
      }
      handleNext();
    },
    [currentIndex, handleNext, isSample, reviewCards]
  );

  const handleShuffle = useCallback(() => {
    setIsFlipped(false);
    setIsComplete(false);
    setCurrentIndex(0);

    if (!isShuffled) {
      const shuffled = [...flashcards].sort(() => Math.random() - 0.5);
      setReviewCards(shuffled);
      setIsShuffled(true);
    } else {
      setReviewCards(flashcards);
      setIsShuffled(false);
    }
  }, [flashcards, isShuffled]);

  const handleRestart = () => {
    setIsComplete(false);
    setCurrentIndex(0);
    setDirection(1);
    setIsFlipped(false);
    setMarks({});
    setReviewCards(isShuffled ? [...flashcards].sort(() => Math.random() - 0.5) : flashcards);
  };

  const handleReviewMissed = () => {
    const missed = reviewCards.filter((card) => marks[card.id] === 'missed');
    if (missed.length === 0) return;
    setReviewCards(missed);
    setMarks({});
    setIsComplete(false);
    setCurrentIndex(0);
    setDirection(1);
    setIsFlipped(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isComplete || e.altKey || e.ctrlKey || e.metaKey) return;

      switch (e.key) {
        case ' ':
        case 'Enter':
          // A focused control (including the card itself) handles these natively.
          if (isInteractiveTarget(e.target)) return;
          e.preventDefault();
          handleFlip();
          break;
        case 'ArrowRight':
        case 'ArrowDown':
          if (isInteractiveTarget(e.target) && !(e.target as HTMLElement).closest('button')) return;
          e.preventDefault();
          handleNext();
          break;
        case '1':
        case '2':
          if (!isFlipped || isInteractiveTarget(e.target)) return;
          e.preventDefault();
          handleMark(e.key === '1' ? 'missed' : 'got');
          break;
        case 'ArrowLeft':
        case 'ArrowUp':
          if (isInteractiveTarget(e.target) && !(e.target as HTMLElement).closest('button')) return;
          e.preventDefault();
          handlePrevious();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleFlip, handleMark, handleNext, handlePrevious, isComplete, isFlipped]);

  if (flashcards.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <Layers className="mb-4 h-8 w-8 text-warm-300" aria-hidden="true" />
        <h2 className="text-2xl font-semibold text-warm-900">
          {allHref ? 'Nothing due right now' : 'No flashcards yet'}
        </h2>
        <p className="mt-2 max-w-sm text-pretty text-warm-800">
          {allHref
            ? `You’re up to date.${nextDueAt ? ` The next card is back ${whenText(nextDueAt)}.` : ''}`
            : 'Generate some flashcards in the class dashboard to start studying.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {allHref ? (
            <Button asChild size="lg">
              <Link href={allHref}>Practise all anyway</Link>
            </Button>
          ) : null}
          <Button asChild variant="outline" size="lg">
            <Link href={backHref}>
              <ArrowLeft aria-hidden="true" />
              Back to class
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  if (isComplete) {
    const got = reviewCards.filter((card) => marks[card.id] === 'got');
    const back = nextDue(got);
    return (
      <CompletionScreen
        totalReviewed={reviewCards.length}
        got={got.length}
        backWhen={back ? whenText(back) : null}
        unsaved={unsaved}
        isSample={isSample}
        missed={reviewCards.filter((card) => marks[card.id] === 'missed').length}
        onReviewMissed={handleReviewMissed}
        onRestart={handleRestart}
        backHref={backHref}
      />
    );
  }

  const currentCard = reviewCards[currentIndex];

  return (
    <div className="flex flex-col items-center py-8">
      <div className="w-full max-w-3xl">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-3 mb-6 h-9 text-warm-900 hover:bg-white/60"
        >
          <Link href={backHref}>
            <ArrowLeft aria-hidden="true" />
            Back to class
          </Link>
        </Button>

        <div className="flex flex-col items-center gap-6">
          <ProgressBar current={currentIndex + 1} done={currentIndex} total={reviewCards.length} />

          <div className="w-full overflow-hidden px-1 py-2 sm:overflow-visible sm:px-0">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={currentCard.id}
                custom={direction}
                variants={cardVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ ...easeOut, duration: 0.24 }}
              >
                <StudyCard flashcard={currentCard} isFlipped={isFlipped} onFlip={handleFlip} />
              </motion.div>
            </AnimatePresence>
          </div>

          <ReviewControls
            onPrevious={handlePrevious}
            onNext={handleNext}
            onFlip={handleFlip}
            onMark={handleMark}
            onShuffle={handleShuffle}
            isFlipped={isFlipped}
            hasPrevious={currentIndex > 0}
            isLast={currentIndex === reviewCards.length - 1}
            isShuffled={isShuffled}
          />
        </div>
      </div>
    </div>
  );
}
