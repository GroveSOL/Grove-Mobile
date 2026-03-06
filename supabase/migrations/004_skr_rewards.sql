-- Migration 004: $SKR reward history, user profiles, social graph, charities,
--                and notification subscriptions
--
-- skr_reward_history: records every $SKR transfer from GROVE reward pool to users
-- users: GROVE user profiles (wallet-keyed)
-- follows: social graph
-- approved_charities: governance-approved slash destinations
-- notification_subscriptions: push notification preferences per commitment

-- ── skr_reward_history ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS skr_reward_history (
  id               UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address   TEXT          NOT NULL,
  amount_skr       TEXT          NOT NULL,     -- 9-decimal $SKR amount as text
  commitment_id    UUID          REFERENCES commitments(id) ON DELETE SET NULL,
  source           TEXT          NOT NULL
                     CHECK (source IN ('commitment_completion','pod_verification_bonus')),
  tx_signature     TEXT,                       -- Solana tx sig of the $SKR transfer
  earned_at        TIMESTAMPTZ   NOT NULL DEFAULT now(),
  claimed          BOOLEAN       NOT NULL DEFAULT false
);

-- Keep skr_reward_entries as an alias view for backward compatibility with existing code
CREATE OR REPLACE VIEW skr_reward_entries AS
  SELECT
    id,
    wallet_address          AS wallet,
    amount_skr,
    commitment_id,
    ''                      AS commitment_title,  -- populated by JOIN in hooks
    source,
    tx_signature,
    earned_at,
    claimed
  FROM skr_reward_history;

-- ── users ─────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
  wallet_address              TEXT          PRIMARY KEY,
  display_name                TEXT,
  avatar_uri                  TEXT,
  total_skr_earned_from_grove TEXT          NOT NULL DEFAULT '0',  -- 9-decimal, cumulative
  total_commitments_completed INTEGER       NOT NULL DEFAULT 0,
  is_public                   BOOLEAN       NOT NULL DEFAULT true,
  created_at                  TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- ── follows ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS follows (
  follower_wallet   TEXT        NOT NULL,
  following_wallet  TEXT        NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_wallet, following_wallet)
);

-- ── approved_charities ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS approved_charities (
  wallet_address   TEXT          PRIMARY KEY,
  name             TEXT          NOT NULL,
  mission          TEXT          NOT NULL,
  logo_uri         TEXT,
  total_sol        TEXT          NOT NULL DEFAULT '0',   -- lamports received (text bigint)
  total_usdc       TEXT          NOT NULL DEFAULT '0',   -- 6-decimal USDC received
  is_active        BOOLEAN       NOT NULL DEFAULT true,
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- ── notification_subscriptions ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS notification_subscriptions (
  wallet           TEXT          NOT NULL,
  commitment_id    UUID          NOT NULL REFERENCES commitments(id) ON DELETE CASCADE,
  push_token       TEXT          NOT NULL,
  notify_on        TEXT[]        NOT NULL DEFAULT ARRAY['check_in_reminder','pod_verification','slash','completion'],
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
  PRIMARY KEY (wallet, commitment_id)
);

-- ── indexes ──────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_skr_history_wallet    ON skr_reward_history(wallet_address);
CREATE INDEX IF NOT EXISTS idx_skr_history_claimed   ON skr_reward_history(wallet_address, claimed);
CREATE INDEX IF NOT EXISTS idx_skr_history_commitment ON skr_reward_history(commitment_id);
CREATE INDEX IF NOT EXISTS idx_follows_follower       ON follows(follower_wallet);
CREATE INDEX IF NOT EXISTS idx_follows_following      ON follows(following_wallet);
CREATE INDEX IF NOT EXISTS idx_notif_subs_wallet      ON notification_subscriptions(wallet);

-- ── RLS ───────────────────────────────────────────────────────────────────────

ALTER TABLE skr_reward_history        ENABLE ROW LEVEL SECURITY;
ALTER TABLE users                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE approved_charities        ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_subscriptions ENABLE ROW LEVEL SECURITY;

-- SKR rewards: only wallet owner can read/write their own records
CREATE POLICY "skr_history_read"  ON skr_reward_history FOR SELECT
  USING (wallet_address = current_setting('app.wallet_address', true));
CREATE POLICY "skr_history_write" ON skr_reward_history FOR ALL
  USING (wallet_address = current_setting('app.wallet_address', true));

-- Users: public read, owner write
CREATE POLICY "users_read"  ON users FOR SELECT
  USING (is_public OR wallet_address = current_setting('app.wallet_address', true));
CREATE POLICY "users_write" ON users FOR ALL
  USING (wallet_address = current_setting('app.wallet_address', true));

-- Follows: owner read/write
CREATE POLICY "follows_read"  ON follows FOR SELECT
  USING (follower_wallet = current_setting('app.wallet_address', true));
CREATE POLICY "follows_write" ON follows FOR ALL
  USING (follower_wallet = current_setting('app.wallet_address', true));

-- Approved charities: public read, service role write
CREATE POLICY "charities_read"  ON approved_charities FOR SELECT USING (true);

-- Notification subs: owner read/write
CREATE POLICY "notif_subs_read"  ON notification_subscriptions FOR SELECT
  USING (wallet = current_setting('app.wallet_address', true));
CREATE POLICY "notif_subs_write" ON notification_subscriptions FOR ALL
  USING (wallet = current_setting('app.wallet_address', true));

