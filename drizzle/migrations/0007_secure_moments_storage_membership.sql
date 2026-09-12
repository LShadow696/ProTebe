DROP POLICY IF EXISTS moments_storage_couple ON storage.objects;

CREATE POLICY moments_storage_couple
ON storage.objects
FOR ALL
TO authenticated
USING (
  bucket_id = 'moments'
  AND public.is_couple_member(auth.uid())
)
WITH CHECK (
  bucket_id = 'moments'
  AND public.is_couple_member(auth.uid())
);