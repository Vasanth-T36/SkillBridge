
CREATE POLICY "team can read workspace files"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'workspace-files'
    AND public.is_project_teammate((split_part(name,'/',1))::uuid, auth.uid())
  );

CREATE POLICY "team can upload workspace files"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'workspace-files'
    AND public.is_project_teammate((split_part(name,'/',1))::uuid, auth.uid())
    AND owner = auth.uid()
  );

CREATE POLICY "uploader can delete workspace files"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'workspace-files'
    AND (owner = auth.uid() OR public.is_project_owner((split_part(name,'/',1))::uuid, auth.uid()))
  );
