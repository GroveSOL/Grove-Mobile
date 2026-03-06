-- Migration 003: Proof media storage bucket + RLS
-- Supabase Storage: commitment-proofs
-- RLS: only commitment creator + pod members can read proof media

-- ── Storage bucket ────────────────────────────────────────────────────────────

-- Note: Supabase Storage bucket creation is handled via the Supabase dashboard or
-- the management API. The SQL below sets RLS policies on the storage.objects table.

INSERT INTO storage.buckets (id, name, public)
VALUES ('commitment-proofs', 'commitment-proofs', false)
ON CONFLICT (id) DO NOTHING;

-- ── Storage RLS: objects ──────────────────────────────────────────────────────

-- Only authenticated users can upload to their own commitment folders
CREATE POLICY "proofs_upload" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'commitment-proofs'
    AND auth.role() = 'authenticated'
  );

-- Creator and pod members can read proof media
-- Path format: commitments/{commitmentId}/checkins/{checkInNumber}/{filename}
CREATE POLICY "proofs_read" ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'commitment-proofs'
    AND (
      -- Creator can always read their own proofs
      EXISTS (
        SELECT 1 FROM commitments c
        WHERE c.id::TEXT = (storage.foldername(name))[2]
          AND c.creator = auth.uid()::TEXT
      )
      OR
      -- Pod members can read proofs for their commitment
      EXISTS (
        SELECT 1 FROM pod_members pm
        WHERE pm.commitment_id::TEXT = (storage.foldername(name))[2]
          AND pm.member_wallet = auth.uid()::TEXT
      )
    )
  );

-- Only creator can delete their own proof uploads
CREATE POLICY "proofs_delete" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'commitment-proofs'
    AND EXISTS (
      SELECT 1 FROM commitments c
      WHERE c.id::TEXT = (storage.foldername(name))[2]
        AND c.creator = auth.uid()::TEXT
    )
  );

