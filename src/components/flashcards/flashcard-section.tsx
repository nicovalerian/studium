'use client';

import Link from 'next/link';
import { Layers, Play } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { easeOut } from '@/lib/motion';
import type { WorkspaceAccessState } from '@/lib/auth/access';
import { isDue, nextDue, whenText } from '@/lib/flashcards/schedule';
import { GenerateButton } from './generate-button';
import { FlashcardItem, Flashcard } from './flashcard-item';

interface FlashcardSectionProps {
  classId: string | null;
  flashcards: Flashcard[];
  onFlashcardsChange: (flashcards: Flashcard[]) => void;
  hasDocuments: boolean;
  workspaceState?: WorkspaceAccessState;
  onBlockedAction?: () => void;
}

export function FlashcardSection({
  classId,
  flashcards,
  onFlashcardsChange,
  hasDocuments,
  workspaceState = 'verified',
  onBlockedAction,
}: FlashcardSectionProps) {
  const isReadOnly = workspaceState !== 'verified';
  const due = flashcards.filter((card) => isDue(card)).length;
  const next = nextDue(flashcards);
  const studyHref = classId ? `/class/${classId}/flashcards` : '/dashboard/flashcards';

  const handleGenerateComplete = (newFlashcards: Flashcard[]) => {
    onFlashcardsChange([...flashcards, ...newFlashcards]);
  };

  const handleUpdate = (id: string, updates: Partial<Flashcard>) => {
    onFlashcardsChange(flashcards.map((f) => (f.id === id ? { ...f, ...updates } : f)));
  };

  const handleDelete = (id: string) => {
    onFlashcardsChange(flashcards.filter((f) => f.id !== id));
  };

  return (
    <div className="flex h-full flex-col gap-4">
      <p className="text-sm text-warm-600">
        <span className="font-semibold tabular-nums text-warm-900">{flashcards.length}</span>{' '}
        {flashcards.length === 1 ? 'card' : 'cards'}
        {due > 0 && due < flashcards.length ? `, ${due} due now` : ''}
      </p>

      {flashcards.length > 0 && (
        <div className="space-y-2">
          {due > 0 ? (
            <Button asChild className="min-h-11 w-full font-semibold">
              <Link href={studyHref}>
                <Play aria-hidden="true" /> Study {due === 1 ? '1 card' : `${due} cards`}
              </Link>
            </Button>
          ) : (
            <p className="text-[15px] text-warm-800">
              <span className="font-bold">Nothing due.</span>
              {next ? ` The next card is back ${whenText(next)}.` : ''}
            </p>
          )}
          {due < flashcards.length ? (
            <Button asChild variant="outline" className="min-h-11 w-full font-semibold">
              <Link href={`${studyHref}?all=1`}>Practise all {flashcards.length}</Link>
            </Button>
          ) : null}
        </div>
      )}

      <GenerateButton
        classId={classId}
        onGenerateComplete={handleGenerateComplete}
        disabled={!hasDocuments}
        workspaceState={workspaceState}
        onBlockedAction={onBlockedAction}
        secondary={flashcards.length > 0}
      />

      {isReadOnly && flashcards.length > 0 ? (
        <p className="text-sm text-warm-700">
          {workspaceState === 'guest'
            ? 'Sample cards. With an account they’re written from your own files.'
            : 'Flashcards stay read-only until your email is verified.'}
        </p>
      ) : null}

      <div className="flex-1">
        {flashcards.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl bg-warm-50 px-4 py-8 text-center">
            <Layers className="mb-3 h-7 w-7 text-warm-300" aria-hidden="true" />
            <p className="text-sm font-semibold text-warm-700">No flashcards yet</p>
            <p className="mt-1 max-w-[15rem] text-sm text-warm-500">
              {hasDocuments
                ? 'Generate a set from your documents to start studying.'
                : 'Upload documents first to generate flashcards.'}
            </p>
          </div>
        ) : (
          <ul className="border-t-2 border-warm-800 pb-2">
            <AnimatePresence initial={false}>
              {flashcards.map((flashcard, index) => (
                <motion.li
                  key={flashcard.id}
                  layout="position"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  transition={easeOut}
                >
                  <FlashcardItem
                    flashcard={flashcard}
                    index={index}
                    onUpdate={handleUpdate}
                    onDelete={handleDelete}
                    isReadOnly={isReadOnly}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </div>
  );
}
