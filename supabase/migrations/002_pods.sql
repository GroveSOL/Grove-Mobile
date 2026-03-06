-- Migration 002: Pod members, pod invitations, and verification votes
-- Enable Realtime on verification_votes and pod_invitations

-- ── pod_members ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS pod_members (
  id                   UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  commitment_id        UUID          NOT NULL REFERENCES commitments(id) ON DELETE CASCADE,
  member_wallet        TEXT          NOT NULL,
  display_name         TEXT,
  avatar_uri           TEXT,
  role                 TEXT          NOT NULL CHECK (role IN ('CREATOR','ACCOUNTABILITY_PARTNER')),
  invite_accepted_at   TIMESTAMPTZ,
  trust_score          INTEGER       NOT NULL DEFAULT 50 CHECK (trust_score BETWEEN 0 AND 100),
  total_verifications  INTEGER       NOT NULL DEFAULT 0,
  correct_verifications INTEGER      NOT NULL DEFAULT 0,
  joined_at            TIMESTAMPTZ   NOT NULL DEFAULT now(),
  UNIQUE (commitment_id, member_wallet)
);

-- ── pod_invitations ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS pod_invitations (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  commitment_id    UUID        NOT NULL REFERENCES commitments(id) ON DELETE CASCADE,
  invited_by       TEXT        NOT NULL,
  invited_wallet   TEXT        NOT NULL,
  status           TEXT        NOT NULL DEFAULT 'PENDING'
                     CHECK (status IN ('PENDING','ACCEPTED','DECLINED','EXPIRED')),
  expires_at       TIMESTAMPTZ NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (commitment_id, invited_wallet)
);

-- ── verification_votes ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS verification_votes (
  id                  UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  check_in_record_id  UUID          NOT NULL REFERENCES check_in_records(id) ON DELETE CASCADE,
  voter               TEXT          NOT NULL,
  vote                TEXT          NOT NULL CHECK (vote IN ('APPROVE','REJECT')),
  rejection_reason    TEXT,
  tx_signature        TEXT          NOT NULL,
  voted_at            TIMESTAMPTZ   NOT NULL DEFAULT now(),
  UNIQUE (check_in_record_id, voter)
);

-- ── indexes ──────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_pod_members_commitment    ON pod_members(commitment_id);
CREATE INDEX IF NOT EXISTS idx_pod_members_wallet        ON pod_members(member_wallet);
CREATE INDEX IF NOT EXISTS idx_pod_invitations_wallet    ON pod_invitations(invited_wallet);
CREATE INDEX IF NOT EXISTS idx_pod_invitations_status    ON pod_invitations(status);
CREATE INDEX IF NOT EXISTS idx_verification_votes_record ON verification_votes(check_in_record_id);

-- ── RLS ───────────────────────────────────────────────────────────────────────

ALTER TABLE pod_members       ENABLE ROW LEVEL SECURITY;
ALTER TABLE pod_invitations   ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pod_members_read"  ON pod_members  FOR SELECT USING (true);
CREATE POLICY "pod_members_write" ON pod_members  FOR ALL
  USING (member_wallet = current_setting('app.wallet_address', true));

CREATE POLICY "pod_invitations_read" ON pod_invitations FOR SELECT
  USING (
    invited_wallet = current_setting('app.wallet_address', true)
    OR invited_by  = current_setting('app.wallet_address', true)
  );
CREATE POLICY "pod_invitations_write" ON pod_invitations FOR ALL
  USING (
    invited_by     = current_setting('app.wallet_address', true)
    OR invited_wallet = current_setting('app.wallet_address', true)
  );

CREATE POLICY "verification_votes_read"  ON verification_votes FOR SELECT USING (true);
CREATE POLICY "verification_votes_write" ON verification_votes FOR INSERT
  WITH CHECK (voter = current_setting('app.wallet_address', true));

-- ── Realtime ─────────────────────────────────────────────────────────────────

ALTER PUBLICATION supabase_realtime ADD TABLE verification_votes;
ALTER PUBLICATION supabase_realtime ADD TABLE pod_invitations;

