import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/branding/logo';
import { FlashcardReview } from '@/components/flashcards/flashcard-review';
import { Button } from '@/components/ui/button';
import { buildLoginHref } from '@/lib/auth/access';
import { CARDS } from '@/lib/sample-notes';

export const metadata: Metadata = { title: 'Sample flashcards - Studium' };

/** The review screen with the sample cards, for people without an account. */
export default function SampleFlashcardsPage() {
  return (
    <div className="min-h-screen bg-marker-pink">
      <header className="border-b-2 border-warm-900 bg-white">
        <div className="flex h-16 items-center justify-between gap-4 px-4 lg:px-5">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <Link href="/dashboard" aria-label="Back to the sample workspace" className="shrink-0">
              <Logo size="sm" />
            </Link>
            <span className="hidden h-8 w-px bg-warm-200 sm:block" aria-hidden="true" />
            <h1 className="text-base font-semibold leading-snug text-warm-900 max-sm:sr-only sm:text-lg">
              Sample flashcards
            </h1>
          </div>
          <Button asChild size="sm">
            <Link href={buildLoginHref('/dashboard', 'signup')}>Create account</Link>
          </Button>
        </div>
      </header>
      <main id="main-content" className="container mx-auto px-4" tabIndex={-1}>
        <FlashcardReview flashcards={CARDS} backHref="/dashboard" isSample />
      </main>
    </div>
  );
}
