'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2, Check, X, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ReviewState } from '@/lib/flashcards/schedule';
import { useToast } from '@/hooks/use-toast';

export interface Flashcard extends ReviewState {
  id: string;
  front: string;
  back: string;
}

interface FlashcardItemProps {
  flashcard: Flashcard;
  onUpdate: (id: string, updates: Partial<Flashcard>) => void;
  onDelete: (id: string) => void;
  isReadOnly?: boolean;
  /** Position in the list, shown as a number before the question. */
  index?: number;
}

export function FlashcardItem({
  flashcard,
  onUpdate,
  onDelete,
  isReadOnly = false,
  index,
}: FlashcardItemProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editFront, setEditFront] = useState(flashcard.front);
  const [editBack, setEditBack] = useState(flashcard.back);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch(`/api/flashcards/${flashcard.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ front: editFront, back: editBack }),
      });

      if (!response.ok) throw new Error('Failed to update flashcard');

      onUpdate(flashcard.id, { front: editFront, back: editBack });
      setIsEditing(false);
      toast({ title: 'Flashcard updated' });
    } catch {
      toast({
        title: 'Error',
        description: 'Failed to save changes',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this flashcard?')) return;

    try {
      const response = await fetch(`/api/flashcards/${flashcard.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to delete flashcard');

      onDelete(flashcard.id);
      toast({ title: 'Flashcard deleted' });
    } catch {
      toast({
        title: 'Error',
        description: 'Failed to delete flashcard',
        variant: 'destructive',
      });
    }
  };

  if (isEditing) {
    return (
      <Card className="border-primary/40">
        <CardContent className="space-y-3 p-4">
          <div>
            <label
              htmlFor={`flashcard-${flashcard.id}-front`}
              className="text-sm font-semibold text-warm-700"
            >
              Question
            </label>
            <textarea
              id={`flashcard-${flashcard.id}-front`}
              value={editFront}
              onChange={(e) => setEditFront(e.target.value)}
              className="mt-1.5 flex min-h-[64px] w-full resize-none rounded-lg border border-warm-300 bg-white px-3 py-2 text-sm text-warm-800 shadow-sm placeholder:text-warm-400 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50"
              rows={2}
            />
          </div>
          <div>
            <label
              htmlFor={`flashcard-${flashcard.id}-back`}
              className="text-sm font-semibold text-warm-700"
            >
              Answer
            </label>
            <textarea
              id={`flashcard-${flashcard.id}-back`}
              value={editBack}
              onChange={(e) => setEditBack(e.target.value)}
              className="mt-1.5 flex min-h-[64px] w-full resize-none rounded-lg border border-warm-300 bg-white px-3 py-2 text-sm text-warm-800 shadow-sm placeholder:text-warm-400 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50"
              rows={2}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setIsEditing(false)}
              disabled={isSaving}
            >
              <X aria-hidden="true" /> Cancel
            </Button>
            <Button size="sm" onClick={handleSave} disabled={isSaving}>
              <Check aria-hidden="true" /> Save
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div
      className={cn(
        'group relative border-b border-warm-200 transition-colors',
        isOpen ? 'bg-warm-50' : 'hover:bg-warm-50'
      )}
    >
      <div className="flex items-start gap-1">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls={`flashcard-${flashcard.id}-answer`}
          className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-xl px-3.5 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {typeof index === 'number' ? (
            <span className="mt-[3px] w-5 shrink-0 text-right text-xs tabular-nums text-warm-500">
              {index + 1}
            </span>
          ) : null}
          <span className="min-w-0 flex-1">
            <span className="block font-sans text-[16px] leading-snug text-warm-900">
              {flashcard.front}
            </span>
            <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-primary">
              {isOpen ? 'Hide answer' : 'Show answer'}
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 transition-transform duration-200',
                  isOpen && 'rotate-180'
                )}
                aria-hidden="true"
              />
            </span>
          </span>
        </button>

        {!isReadOnly ? (
          <div className="flex shrink-0 gap-0.5 p-1.5 opacity-100 transition-opacity focus-within:opacity-100 sm:absolute sm:right-1 sm:top-1 sm:rounded-lg sm:bg-card sm:p-1 sm:opacity-0 sm:shadow-raised sm:group-hover:opacity-100">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 rounded-lg text-warm-500"
              onClick={() => setIsEditing(true)}
              aria-label="Edit flashcard"
            >
              <Pencil className="!size-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 rounded-lg text-warm-500 hover:bg-destructive/10 hover:text-destructive"
              onClick={handleDelete}
              aria-label="Delete flashcard"
            >
              <Trash2 className="!size-3.5" aria-hidden="true" />
            </Button>
          </div>
        ) : null}
      </div>

      <div
        id={`flashcard-${flashcard.id}-answer`}
        hidden={!isOpen}
        className="mx-3.5 mb-3 ml-[2.9rem] border-l-2 border-warm-800 px-3 py-1 font-sans text-[16px] leading-snug text-warm-800"
      >
        <span className="sr-only">Answer: </span>
        {flashcard.back}
      </div>
    </div>
  );
}
