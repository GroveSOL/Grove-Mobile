-- Migration 001: Commitments, check-in records, and slash events
-- GROVE on-chain habit commitment staking
--
-- Schema aligned with spec: smallint for enum columns, bigint stored as text for token amounts,
-- updated_at trigger, UNIQUE on on_chain_address, Realtime enabled.

-- ── commitments ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS commitments (
  id                       UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  on_chain_address         TEXT          UNIQUE NOT NULL,
  creator                  TEXT          NOT NULL,  -- wallet public key (base58)
  title                    TEXT          NOT NULL CHECK (char_length(title) <= 80),
  description              TEXT          CHECK (char_length(description) <= 300),
  proof_requirements       TEXT          NOT NULL DEFAULT '',
  category                 SMALLINT      NOT NULL,
  frequency                SMALLINT      NOT NULL,
  duration_days            SMALLINT      NOT NULL CHECK (duration_days IN (7,14,21,30,60,90)),
  start_date               TIMESTAMPTZ,
  end_date                 TIMESTAMPTZ,
  check_in_deadline_hour   SMALLINT      NOT NULL DEFAULT 23 CHECK (check_in_deadline_hour BETWEEN 0 AND 23),
  stake_sol                TEXT          NOT NULL DEFAULT '0',   -- lamports as text (bigint)
  stake_usdc               TEXT          NOT NULL DEFAULT '0',   -- 6-decimal USDC as text
  total_stake_usd_equivalent NUMERIC     NOT NULL DEFAULT 0,
  slash_destination        SMALLINT      NOT NULL DEFAULT 0,
  charity_address          TEXT,
  slash_percent_per_miss   SMALLINT      NOT NULL DEFAULT 10 CHECK (slash_percent_per_miss IN (5,10,20,50,100)),
  pod_size                 SMALLINT      NOT NULL DEFAULT 3 CHECK (pod_size IN (3,4,5)),
  required_approvals       SMALLINT      NOT NULL DEFAULT 2,
  status                   SMALLINT      NOT NULL DEFAULT 0,
  total_check_ins_required SMALLINT      NOT NULL,
  completed_check_ins      SMALLINT      NOT NULL DEFAULT 0,
  missed_check_ins         SMALLINT      NOT NULL DEFAULT 0,
  current_streak           SMALLINT      NOT NULL DEFAULT 0,
  longest_streak           SMALLINT      NOT NULL DEFAULT 0,
  skr_reward_per_checkin   TEXT          NOT NULL DEFAULT '0',  -- 9-decimal $SKR as text
  pending_skr_reward       TEXT          NOT NULL DEFAULT '0',  -- accrued $SKR (updated on each approval)
  skr_reward_claimed       BOOLEAN       NOT NULL DEFAULT false,
  created_at               TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at               TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- Auto-update updated_at on every row change
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER commitments_updated_at
  BEFORE UPDATE ON commitments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ── check_in_records ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS check_in_records (
  id                       UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  on_chain_address         TEXT          NOT NULL DEFAULT '',
  commitment_id            UUID          NOT NULL REFERENCES commitments(id) ON DELETE CASCADE,
  commitment_address       TEXT          NOT NULL,
  creator                  TEXT          NOT NULL,  -- creator wallet (base58)
  check_in_number          INTEGER       NOT NULL,
  scheduled_date           TIMESTAMPTZ   NOT NULL,
  submitted_at             TIMESTAMPTZ,
  proof_media_uri          TEXT,
  proof_media_type         TEXT          CHECK (proof_media_type IN ('photo','video')),
  proof_note               TEXT,
  status                   TEXT          NOT NULL DEFAULT 'PENDING'
                             CHECK (status IN ('PENDING','SUBMITTED','APPROVED','REJECTED','MISSED')),
  approvals_received       INTEGER       NOT NULL DEFAULT 0,
  rejections_received      INTEGER       NOT NULL DEFAULT 0,
  verification_deadline    TIMESTAMPTZ   NOT NULL,
  tx_signature             TEXT,
  UNIQUE (commitment_id, check_in_number)
);

-- ── slash_events ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS slash_events (
  id                       UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  commitment_id            UUID          NOT NULL REFERENCES commitments(id) ON DELETE CASCADE,
  check_in_record_id       UUID          NOT NULL REFERENCES check_in_records(id),
  slashed_wallet           TEXT          NOT NULL,
  slash_amount_sol         TEXT          NOT NULL DEFAULT '0',
  slash_amount_usdc        TEXT          NOT NULL DEFAULT '0',
  destination_type         TEXT          NOT NULL,
  destination_address      TEXT          NOT NULL,
  tx_signature             TEXT          NOT NULL,
  occurred_at              TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- ── indexes ──────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_commitments_creator       ON commitments(creator, status);
CREATE INDEX IF NOT EXISTS idx_commitments_status        ON commitments(status, updated_at);
CREATE INDEX IF NOT EXISTS idx_commitments_on_chain      ON commitments(on_chain_address);
CREATE INDEX IF NOT EXISTS idx_check_in_records_commitment ON check_in_records(commitment_id);
CREATE INDEX IF NOT EXISTS idx_check_in_records_creator  ON check_in_records(creator);
CREATE INDEX IF NOT EXISTS idx_check_in_records_status   ON check_in_records(status);
CREATE INDEX IF NOT EXISTS idx_slash_events_commitment   ON slash_events(commitment_id);

-- ── RLS ───────────────────────────────────────────────────────────────────────

ALTER TABLE commitments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE check_in_records   ENABLE ROW LEVEL SECURITY;
ALTER TABLE slash_events       ENABLE ROW LEVEL SECURITY;

CREATE POLICY "commitments_read"   ON commitments FOR SELECT USING (true);
CREATE POLICY "commitments_write"  ON commitments FOR ALL
  USING (creator = current_setting('app.wallet_address', true));

CREATE POLICY "check_in_records_read"  ON check_in_records FOR SELECT USING (true);
CREATE POLICY "check_in_records_write" ON check_in_records FOR ALL
  USING (creator = current_setting('app.wallet_address', true));

CREATE POLICY "slash_events_read"  ON slash_events FOR SELECT USING (true);

-- ── Realtime ─────────────────────────────────────────────────────────────────

ALTER PUBLICATION supabase_realtime ADD TABLE commitments;
ALTER PUBLICATION supabase_realtime ADD TABLE check_in_records;

-- ── Stored procedures used by Edge Functions ─────────────────────────────────

CREATE OR REPLACE FUNCTION increment_completed_checkins(commitment_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE commitments
  SET completed_check_ins = completed_check_ins + 1,
      current_streak      = current_streak + 1,
      longest_streak      = GREATEST(longest_streak, current_streak + 1),
      updated_at          = now()
  WHERE id = commitment_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION increment_pending_skr(commitment_id UUID, amount TEXT)
RETURNS void AS $$
BEGIN
  -- Treat stored values as numeric strings; use bigint arithmetic via cast
  UPDATE commitments
  SET pending_skr_reward = (pending_skr_reward::NUMERIC + amount::NUMERIC)::TEXT,
      updated_at         = now()
  WHERE id = commitment_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

