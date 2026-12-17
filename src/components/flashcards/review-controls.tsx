'use client';

import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight, Check, RotateCw, Shuffle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ReviewControlsProps {
  onPrevious: () => void;
  onNext: () => void;
  onFlip: () => void;
  onMark: (mark: 'got' | 'missed') => void;
  onShuffle: () => void;
  isFlipped: boolean;
  hasPrevious: boolean;
  isLast: boolean;
  isShuffled: boolean;
}

export function ReviewControls({
  onPrevious,
  onNext,
  onFlip,
  onMark,
  onShuffle,
  isFlipped,
  hasPrevious,
  isLast,
  isShuffled,
}: ReviewControlsProps) {
  return (
    <div className="flex flex-col items-center gap-4">
      {isFlipped ? (
        <div className="flex w-full items-center justify-center gap-3" role="group" aria-label="How did it go?">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onMark('missed')}
            className="min-w-0 flex-1 border-primary/40 text-terracotta-dark hover:bg-terracotta-light sm:min-w-[9.5rem] sm:flex-none"
            aria-keyshortcuts="1"
          >
            <X aria-hidden="true" />
            Missed it
          </Button>
          <Button
            type="button"
            variant="success"
            size="lg"
            onClick={() => onMark('got')}
            className="min-w-0 flex-1 sm:min-w-[9.5rem] sm:flex-none"
            aria-keyshortcuts="2"
          >
            <Check aria-hidden="true" />
            Got it
          </Button>
        </div>
      ) : null}

      <div className="flex w-full items-center justify-center gap-2 sm:w-auto sm:gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          onClick={onPrevious}
          disabled={!hasPrevious}
          aria-label="Previous card"
          aria-keyshortcuts="ArrowLeft"
        >
          <ArrowLeft aria-hidden="true" />
        </Button>

        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={onFlip}
          className="min-w-0 flex-1 px-3 sm:min-w-[10rem] sm:flex-none sm:px-6"
          aria-keyshortcuts="Space"
        >
          <RotateCw className="max-[400px]:hidden" aria-hidden="true" />
          {isFlipped ? 'Show question' : 'Show answer'}
        </Button>

        <Button
          type="button"
          size="lg"
          variant={isFlipped ? 'outline' : isLast ? 'success' : 'default'}
          onClick={onNext}
          className="min-w-0 flex-1 px-3 sm:min-w-[8.5rem] sm:flex-none sm:px-6"
          aria-keyshortcuts="ArrowRight"
        >
          {isLast ? 'Finish' : isFlipped ? 'Skip' : 'Next'}
          {isLast ? <Check aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
        </Button>

        <span className="mx-1 hidden h-8 w-px bg-warm-200 sm:block" aria-hidden="true" />

        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          onClick={onShuffle}
          aria-pressed={isShuffled}
          aria-label={isShuffled ? 'Restore original order' : 'Shuffle cards'}
          className={cn(
            isShuffled ? 'bg-sage-light text-sage-dark hover:bg-sage-light' : 'text-warm-500'
          )}
        >
          <Shuffle aria-hidden="true" />
        </Button>
      </div>

      <p className="hidden flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-warm-500 [@media(hover:hover)]:flex">
        <span className="inline-flex items-center gap-1.5">
          <kbd>Space</kbd> flip
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd aria-label="Left arrow">←</kbd>
          <kbd aria-label="Right arrow">→</kbd> previous / next
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd>1</kbd> missed <kbd>2</kbd> got it
        </span>
      </p>
    </div>
  );
}
