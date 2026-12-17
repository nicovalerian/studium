-- Keep the sources of each answer, so the chips still open after a reload.
ALTER TABLE messages ADD COLUMN IF NOT EXISTS sources JSONB;
