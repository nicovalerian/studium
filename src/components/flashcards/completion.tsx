'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { easeOut, spring } from '@/lib/motion';

interface CompletionScreenProps {
  totalReviewed: number;
  got: number;
  missed: number;
  onReviewMissed: () => void;
  onRestart: () => void;
  classId: string;
}

export function CompletionScreen({
  totalReviewed,
  got,
  missed,
  onReviewMissed,
  onRestart,
  classId,
}: CompletionScreenProps) {
  const skipped = totalReviewed - got - missed;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={easeOut}
      className="flex min-h-[500px] w-full flex-col items-center justify-center p-8 text-center"
      role="status"
    >
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ ...spring, delay: 0.08 }}
        className="mb-6"
      >
        <CheckCircle2 className="h-14 w-14 text-sage-dark" strokeWidth={1.75} aria-hidden="true" />
      </motion.div>

      <h2 className="mb-2 text-3xl font-semibold text-warm-900">Review complete</h2>
      <dl className="mb-8 mt-2 grid w-full max-w-sm grid-cols-3 gap-2">
        {[
          { label: 'Got it', value: got, tone: 'text-sage-dark' },
          { label: 'Missed', value: missed, tone: 'text-terracotta-dark' },
          { label: 'Skipped', value: skipped, tone: 'text-warm-600' },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-warm-200 bg-white px-3 py-3">
            <dt className="text-xs font-medium text-warm-500">{item.label}</dt>
            <dd className={`mt-1 text-2xl font-semibold tabular-nums ${item.tone}`}>{item.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3 sm:flex-row">
        {missed > 0 ? (
          <Button type="button" onClick={onReviewMissed} size="lg" className="min-w-[10rem]" autoFocus>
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
          <Link href={`/class/${classId}`}>
            <ArrowLeft aria-hidden="true" />
            Back to class
          </Link>
        </Button>
      </div>
    </motion.div>
  );
}
