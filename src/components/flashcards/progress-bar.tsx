'use client';

import { Progress } from '@/components/ui/progress';

interface ProgressBarProps {
  current: number;
  /** Cards already answered; the bar fills by these, so card 1 starts empty. */
  done: number;
  total: number;
}

export function ProgressBar({ current, done, total }: ProgressBarProps) {
  const progress = Math.min(100, (done / total) * 100);

  return (
    <div className="w-full space-y-2">
      <p className="font-bold tabular-nums text-warm-900" aria-live="polite">
        Card {current} of {total}
      </p>
      <Progress
        value={progress}
        aria-label={`Card ${current} of ${total}`}
        className="h-2.5 border-2 border-warm-900 bg-white"
      />
    </div>
  );
}
