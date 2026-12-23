'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { easeOut } from '@/lib/motion';

interface CompletionScreenProps {
  totalReviewed: number;
  got: number;
  missed: number;
  onReviewMissed: () => void;
  onRestart: () => void;
  backHref: string;
  /** When the first of the cards you had comes back, such as "tomorrow". */
  backWhen: string | null;
  /** Some marks didn't reach the server. */
  unsaved: boolean;
  isSample: boolean;
}

export function CompletionScreen({
  totalReviewed,
  got,
  missed,
  onReviewMissed,
  onRestart,
  backHref,
  backWhen,
  unsaved,
  isSample,
}: CompletionScreenProps) {
  const skipped = totalReviewed - got - missed;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={easeOut}
      className="flex min-h-[500px] w-full flex-col items-start justify-center py-12 sm:mx-auto sm:max-w-3xl"
      role="status"
    >
      <h2 className="font-display text-[clamp(3.5rem,9vw,7rem)] font-bold leading-[0.88] tracking-[-0.045em]">
        {got} of {totalReviewed}.
      </h2>
      <p className="mb-8 mt-5 max-w-[40ch] text-xl leading-[1.45] text-warm-900">
        {missed > 0
          ? `You missed ${missed}. Go through ${missed === 1 ? 'it' : 'just those'} while it’s fresh.`
          : skipped > 0
            ? 'Nothing marked as missed.'
            : 'You had every one.'}
        {skipped > 0 ? ` ${skipped} skipped.` : ''}
        {backWhen && !unsaved
          ? isSample
            ? ` With your own cards, the ones you had would be back ${backWhen}.`
            : ` The first of the ones you had is back ${backWhen}.`
          : ''}
      </p>
      {unsaved ? (
        <p className="-mt-4 mb-8 max-w-[44ch] font-bold text-destructive" role="alert">
          Some of these marks weren’t saved, so those cards will still be due. Check your
          connection.
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        {missed > 0 ? (
          <Button
            type="button"
            onClick={onReviewMissed}
            size="lg"
            className="min-w-[10rem]"
            autoFocus
          >
            <RotateCcw aria-hidden="true" />
            Review {missed} missed
          </Button>
        ) : null}
        <Button
          type="button"
          onClick={onRestart}
          size="lg"
          variant={missed > 0 ? 'outline' : 'default'}
          className="min-w-[10rem]"
          autoFocus={missed === 0}
        >
          <RotateCcw aria-hidden="true" />
          Review all again
        </Button>

        <Button asChild variant="outline" size="lg" className="min-w-[10rem]">
          <Link href={backHref}>
            <ArrowLeft aria-hidden="true" />
            Back to class
          </Link>
        </Button>
      </div>
    </motion.div>
  );
}
