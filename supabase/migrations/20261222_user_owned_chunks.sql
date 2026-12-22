-- The app writes passages as the signed-in user, so it no longer needs the service role key.
DROP POLICY IF EXISTS "document_chunks_insert" ON document_chunks;
DROP POLICY IF EXISTS "document_chunks_delete" ON document_chunks;
CREATE POLICY "document_chunks_insert" ON document_chunks FOR INSERT
  WITH CHECK (document_id IN (SELECT id FROM documents WHERE user_id = auth.uid()));
CREATE POLICY "document_chunks_delete" ON document_chunks FOR DELETE
  USING (document_id IN (SELECT id FROM documents WHERE user_id = auth.uid()));

-- Searches stay exact: each one only covers one class. An ivfflat index built on an empty table
-- picks its clusters from nothing and then misses matching passages.
CREATE INDEX IF NOT EXISTS documents_class_id_idx ON documents (class_id);
CREATE INDEX IF NOT EXISTS messages_class_id_idx ON messages (class_id, created_at);
DROP INDEX IF EXISTS document_chunks_embedding_idx;
