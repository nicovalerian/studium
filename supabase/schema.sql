-- Studium Database Schema
-- Run this in Supabase SQL Editor

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Classes table
CREATE TABLE classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT classes_user_id_unique UNIQUE (user_id)
);

-- Documents table
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  display_name TEXT,
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  content TEXT NOT NULL,
  embedding_status TEXT DEFAULT 'pending' CHECK (embedding_status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  processing_started_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Document chunks with embeddings (384 dimensions for all-MiniLM-L6-v2)
CREATE TABLE document_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding vector(384),
  chunk_index INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT document_chunks_unique_index UNIQUE (document_id, chunk_index)
);

-- Messages (chat history)
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  -- For assistant replies: the passages the answer drew on, shown as source chips.
  sources JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Flashcards
CREATE TABLE flashcards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  -- When the card is due again. Null until its first review, which counts as due.
  due_at TIMESTAMPTZ,
  interval_days INTEGER NOT NULL DEFAULT 0 CHECK (interval_days >= 0),
  reviews INTEGER NOT NULL DEFAULT 0 CHECK (reviews >= 0),
  lapses INTEGER NOT NULL DEFAULT 0 CHECK (lapses >= 0),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Searches stay exact: each one only covers one class. An ivfflat index built on an empty table
-- picks its clusters from nothing and then misses matching passages.
CREATE INDEX IF NOT EXISTS documents_class_id_idx ON documents (class_id);
CREATE INDEX IF NOT EXISTS messages_class_id_idx ON messages (class_id, created_at);

-- Vector similarity search function
CREATE OR REPLACE FUNCTION match_document_chunks(
  query_embedding vector(384),
  match_threshold FLOAT,
  match_count INT,
  filter_class_id UUID
)
RETURNS TABLE (
  id UUID,
  document_id UUID,
  document_name TEXT,
  content TEXT,
  similarity FLOAT
)
LANGUAGE sql STABLE
SET search_path = public, pg_temp
AS $$
  SELECT
    document_chunks.id,
    document_chunks.document_id,
    COALESCE(documents.display_name, documents.filename) AS document_name,
    document_chunks.content,
    1 - (document_chunks.embedding <=> query_embedding) AS similarity
  FROM document_chunks
  JOIN documents ON documents.id = document_chunks.document_id
  WHERE documents.class_id = filter_class_id
    AND documents.embedding_status = 'completed'
    AND document_chunks.embedding IS NOT NULL
    AND 1 - (document_chunks.embedding <=> query_embedding) > match_threshold
  ORDER BY document_chunks.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- RLS Policies
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE flashcards ENABLE ROW LEVEL SECURITY;

-- CLASSES policies
CREATE POLICY "classes_select" ON classes FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "classes_insert" ON classes FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "classes_update" ON classes FOR UPDATE
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "classes_delete" ON classes FOR DELETE
  USING (auth.uid() = user_id);

-- DOCUMENTS policies
CREATE POLICY "documents_select" ON documents FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "documents_insert" ON documents FOR INSERT
  WITH CHECK (
    auth.uid() = user_id 
    AND class_id IN (SELECT id FROM classes WHERE user_id = auth.uid())
  );
CREATE POLICY "documents_update" ON documents FOR UPDATE
  USING (auth.uid() = user_id) 
  WITH CHECK (
    auth.uid() = user_id 
    AND class_id IN (SELECT id FROM classes WHERE user_id = auth.uid())
  );
CREATE POLICY "documents_delete" ON documents FOR DELETE
  USING (auth.uid() = user_id);

-- DOCUMENT_CHUNKS policies (passages belong to whoever owns the document)
CREATE POLICY "document_chunks_select" ON document_chunks FOR SELECT
  USING (document_id IN (SELECT id FROM documents WHERE user_id = auth.uid()));
CREATE POLICY "document_chunks_insert" ON document_chunks FOR INSERT
  WITH CHECK (document_id IN (SELECT id FROM documents WHERE user_id = auth.uid()));
CREATE POLICY "document_chunks_delete" ON document_chunks FOR DELETE
  USING (document_id IN (SELECT id FROM documents WHERE user_id = auth.uid()));

-- MESSAGES policies
CREATE POLICY "messages_select" ON messages FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "messages_insert" ON messages FOR INSERT
  WITH CHECK (
    auth.uid() = user_id 
    AND class_id IN (SELECT id FROM classes WHERE user_id = auth.uid())
  );
CREATE POLICY "messages_update" ON messages FOR UPDATE
  USING (auth.uid() = user_id) 
  WITH CHECK (
    auth.uid() = user_id 
    AND class_id IN (SELECT id FROM classes WHERE user_id = auth.uid())
  );
CREATE POLICY "messages_delete" ON messages FOR DELETE
  USING (auth.uid() = user_id);

-- FLASHCARDS policies
CREATE POLICY "flashcards_select" ON flashcards FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "flashcards_insert" ON flashcards FOR INSERT
  WITH CHECK (
    auth.uid() = user_id 
    AND class_id IN (SELECT id FROM classes WHERE user_id = auth.uid())
  );
CREATE POLICY "flashcards_update" ON flashcards FOR UPDATE
  USING (auth.uid() = user_id) 
  WITH CHECK (
    auth.uid() = user_id 
    AND class_id IN (SELECT id FROM classes WHERE user_id = auth.uid())
  );
CREATE POLICY "flashcards_delete" ON flashcards FOR DELETE
  USING (auth.uid() = user_id);

-- Limits on everything that calls a model, counted per account and for the whole app.
CREATE TABLE IF NOT EXISTS ai_usage (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_usage_user_idx ON ai_usage (user_id, kind, created_at);
CREATE INDEX IF NOT EXISTS ai_usage_kind_idx ON ai_usage (kind, created_at);

-- No policies: only the function below reads or writes it, so nobody can clear their own count.
ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ai_usage FROM anon, authenticated;

-- Counts one use for the signed-in user. Returns 0 when it is allowed, or the seconds to wait.
CREATE OR REPLACE FUNCTION take_ai_quota(p_kind TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_short_max INT;
  v_short INTERVAL;
  v_day_max INT;
  v_app_max INT;
  v_nth TIMESTAMPTZ;
  v_wait NUMERIC := 0;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'not signed in' USING ERRCODE = '42501';
  END IF;

  CASE p_kind
    WHEN 'chat' THEN
      v_short_max := 20; v_short := INTERVAL '10 minutes'; v_day_max := 100; v_app_max := 1000;
    WHEN 'flashcards' THEN
      v_short_max := 5; v_short := INTERVAL '1 hour'; v_day_max := 15; v_app_max := 150;
    WHEN 'embed' THEN
      v_short_max := 15; v_short := INTERVAL '1 hour'; v_day_max := 40; v_app_max := 400;
    ELSE
      RAISE EXCEPTION 'unknown kind' USING ERRCODE = '22023';
  END CASE;

  -- One at a time per kind, so parallel requests can't slip past the count.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('ai_quota:' || p_kind));

  DELETE FROM public.ai_usage WHERE kind = p_kind AND created_at < now() - INTERVAL '1 day';

  -- The Nth newest use is the one that has to age out before there is room again.
  SELECT created_at INTO v_nth FROM public.ai_usage
    WHERE user_id = v_user AND kind = p_kind AND created_at > now() - v_short
    ORDER BY created_at DESC OFFSET v_short_max - 1 LIMIT 1;
  IF FOUND THEN
    v_wait := GREATEST(v_wait, EXTRACT(EPOCH FROM v_nth + v_short - now()));
  END IF;

  SELECT created_at INTO v_nth FROM public.ai_usage
    WHERE user_id = v_user AND kind = p_kind
    ORDER BY created_at DESC OFFSET v_day_max - 1 LIMIT 1;
  IF FOUND THEN
    v_wait := GREATEST(v_wait, EXTRACT(EPOCH FROM v_nth + INTERVAL '1 day' - now()));
  END IF;

  SELECT created_at INTO v_nth FROM public.ai_usage
    WHERE kind = p_kind
    ORDER BY created_at DESC OFFSET v_app_max - 1 LIMIT 1;
  IF FOUND THEN
    v_wait := GREATEST(v_wait, EXTRACT(EPOCH FROM v_nth + INTERVAL '1 day' - now()));
  END IF;

  IF v_wait > 0 THEN
    RETURN CEIL(v_wait)::INT;
  END IF;

  INSERT INTO public.ai_usage (user_id, kind) VALUES (v_user, p_kind);
  RETURN 0;
END;
$$;

REVOKE ALL ON FUNCTION take_ai_quota(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION take_ai_quota(TEXT) TO authenticated;
