/**
 * $SKR token data types for GROVE.
 *
 * $SKR (Seeker) is the OFFICIAL native token of the Solana Mobile Seeker ecosystem.
 * GROVE does NOT create or deploy its own token — it integrates with the existing $SKR.
 * Mint address: SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3
 */

/** $SKR token balance for a wallet */
export interface SKRBalance {
  /** Wallet public key (base58) */
  wallet: string;
  /** Raw balance in 9-decimal SPL token units (1 SKR = 1_000_000_000n) */
  rawBalance: bigint;
  /** Pre-formatted display string for UI, e.g. "1,234.56 SKR" */
  displayBalance: string;
  /** USD equivalent computed from live Jupiter/CoinGecko price */
  usdValue: number;
}

/** A single $SKR reward entry earned through GROVE */
export interface SKRRewardEntry {
  id: string;
  /** Recipient wallet public key (base58) */
  wallet: string;
  /** Amount in 9-decimal SPL token units */
  amountSKR: bigint;
  commitmentId: string;
  commitmentTitle: string;
  source: 'commitment_completion' | 'pod_verification_bonus';
  /** Solana transaction signature of the transfer, null if pending */
  txSignature: string | null;
  earnedAt: string;
  /** Whether the reward has been transferred to the user's wallet */
  claimed: boolean;
}

/**
 * Configuration for the GROVE $SKR reward pool.
 * GROVE transfers $SKR from its reward pool wallet to users upon verified completion.
 * No new $SKR is minted — GROVE earns $SKR from ecosystem grants and protocol revenue.
 */
export interface SKRRewardPoolConfig {
  /** GROVE-controlled wallet that holds the $SKR reward pool */
  groveRewardWallet: string;
  /**
   * $SKR reward per check-in, keyed by commitment duration (days).
   * Values are in 9-decimal bigint units.
   * Longer commitments earn more $SKR per check-in.
   */
  skrPerCheckinByDuration: Record<number, bigint>;
  /** Total $SKR remaining in the reward pool (9-decimal units) */
  poolBalance: bigint;
  /** ISO timestamp of last pool balance sync */
  lastSyncedAt: string;
}

/** Live $SKR price data from Jupiter or CoinGecko */
export interface SKRPriceData {
  priceUsd: number;
  priceChange24hPct: number;
  volume24hUsd: number;
  marketCapUsd: number;
  lastUpdatedAt: string;
  source: 'jupiter' | 'coingecko';
}

/** Aggregated $SKR earning summary for a user */
export interface SKREarningSummary {
  wallet: string;
  totalEarnedSKR: bigint;
  totalClaimedSKR: bigint;
  pendingClaimSKR: bigint;
  totalCommitmentsCompleted: number;
  totalCheckInsCompleted: number;
  averageSKRPerCommitment: bigint;
}
