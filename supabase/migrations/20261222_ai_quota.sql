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
