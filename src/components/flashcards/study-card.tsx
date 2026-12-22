'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { spring } from '@/lib/motion';
import { Flashcard } from './flashcard-item';

interface StudyCardProps {
  flashcard: Flashcard;
  isFlipped: boolean;
  onFlip: () => void;
}

const faceClass =
  'absolute inset-0 flex flex-col items-start justify-end border-2 border-warm-900 px-7 py-7 text-left [backface-visibility:hidden] sm:px-10 sm:py-9';

export function StudyCard({ flashcard, isFlipped, onFlip }: StudyCardProps) {
  return (
    <div className="h-[380px] w-full [perspective:1400px] sm:h-[400px]">
      <motion.button
        type="button"
        onClick={onFlip}
        aria-pressed={isFlipped}
        aria-describedby="study-card-hint"
        initial={false}
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={spring}
        className="group relative h-full w-full cursor-pointer [transform-style:preserve-3d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-transparent"
      >
        <span
          className={cn(
            faceClass,
            'bg-card'
          )}
          aria-hidden={isFlipped}
        >
          <span className="absolute left-7 top-6 sm:left-10 font-sans text-base font-bold text-warm-600">
            Question
          </span>
          <span className="max-h-full max-w-[26ch] overflow-y-auto font-display text-[clamp(1.75rem,4.4vw,3rem)] font-bold pb-1.5 leading-[1.08] tracking-[-0.03em] text-warm-900">
            {flashcard.front}
          </span>
        </span>

        <span
          className={cn(
            faceClass,
            'bg-marker-yellow [transform:rotateY(180deg)]'
          )}
          aria-hidden={!isFlipped}
        >
          <span className="absolute left-7 top-6 sm:left-10 font-sans text-base font-bold text-warm-900">
            Answer
          </span>
          <span className="max-h-full max-w-[26ch] overflow-y-auto font-display text-[clamp(1.75rem,4.4vw,3rem)] font-bold pb-1.5 leading-[1.08] tracking-[-0.03em] text-warm-900">
            {flashcard.back}
          </span>
        </span>
      </motion.button>
      <span id="study-card-hint" className="sr-only">
        Press to turn the card.
      </span>
      <p className="sr-only" aria-live="polite">
        {isFlipped ? `Answer: ${flashcard.back}` : ''}
      </p>
    </div>
  );
}
