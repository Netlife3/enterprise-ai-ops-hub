-- ============================================================================
-- Enterprise AI Operations Hub — Storage Buckets
-- ============================================================================

-- 创建 buckets（跳过已存在的）
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('knowledge-docs', 'knowledge-docs', false, 52428800, ARRAY['application/pdf','text/plain','text/markdown','application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('exports', 'exports', false, 104857600, ARRAY['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
ON CONFLICT (id) DO NOTHING;

-- knowledge-docs RLS
DROP POLICY IF EXISTS knowledge_docs_storage_select ON storage.objects;
CREATE POLICY knowledge_docs_storage_select ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'knowledge-docs' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS knowledge_docs_storage_insert ON storage.objects;
CREATE POLICY knowledge_docs_storage_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'knowledge-docs' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS knowledge_docs_storage_delete ON storage.objects;
CREATE POLICY knowledge_docs_storage_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'knowledge-docs' AND (storage.foldername(name))[1] = auth.uid()::text);

-- avatars RLS
DROP POLICY IF EXISTS avatars_storage_select ON storage.objects;
CREATE POLICY avatars_storage_select ON storage.objects FOR SELECT TO public USING (bucket_id = 'avatars');
DROP POLICY IF EXISTS avatars_storage_insert ON storage.objects;
CREATE POLICY avatars_storage_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS avatars_storage_delete ON storage.objects;
CREATE POLICY avatars_storage_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- exports RLS
DROP POLICY IF EXISTS exports_storage_select ON storage.objects;
CREATE POLICY exports_storage_select ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'exports' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS exports_storage_insert ON storage.objects;
CREATE POLICY exports_storage_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'exports' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS exports_storage_delete ON storage.objects;
CREATE POLICY exports_storage_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'exports' AND (storage.foldername(name))[1] = auth.uid()::text);
