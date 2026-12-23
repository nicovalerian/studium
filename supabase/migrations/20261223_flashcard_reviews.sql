-- When each flashcard is due again. A card that was never reviewed has no due date and counts as due.
ALTER TABLE public.flashcards
  ADD COLUMN IF NOT EXISTS due_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS interval_days INTEGER NOT NULL DEFAULT 0 CHECK (interval_days >= 0),
  ADD COLUMN IF NOT EXISTS reviews INTEGER NOT NULL DEFAULT 0 CHECK (reviews >= 0),
  ADD COLUMN IF NOT EXISTS lapses INTEGER NOT NULL DEFAULT 0 CHECK (lapses >= 0);

-- Names in the search function always mean the ones in public, whatever the caller has set.
ALTER FUNCTION public.match_document_chunks(vector, double precision, integer, uuid)
  SET search_path = public, pg_temp;
