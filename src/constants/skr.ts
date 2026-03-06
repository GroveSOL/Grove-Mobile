/**
 * $SKR (Seeker) token constants for GROVE.
 *
 * Devnet $SKR test token for GROVE development/testing.
 * This mint is used only on Solana devnet.
 *
 * Mint address: 5bEGE81psoZf5Lxmyjx5HDhmiUq9cHmwD771uV9qYu76
 * Chain: Solana (SPL Token)
 * Total supply: 10,000,000,000 (10 billion)
 * Decimals: 9
 */
import { PublicKey } from '@solana/web3.js';

/** Devnet $SKR token mint address */
export const SKR_MINT = new PublicKey('5bEGE81psoZf5Lxmyjx5HDhmiUq9cHmwD771uV9qYu76');

/** $SKR token name */
export const SKR_TOKEN_NAME = 'Seeker';

/** $SKR token symbol */
export const SKR_TOKEN_SYMBOL = 'SKR';

/** $SKR decimal places (standard SPL) */
export const SKR_DECIMALS = 9;

/** 1 SKR expressed in base units (9 decimals) */
export const ONE_SKR = 1_000_000_000n;

/** $SKR total supply in base units */
export const SKR_TOTAL_SUPPLY = 10_000_000_000n * ONE_SKR;

/** Official Solana Mobile staking URL for $SKR */
export const SKR_STAKING_URL = 'https://stake.solanamobile.com';

/** Official $SKR explorer link */
export const SKR_EXPLORER_URL =
  'https://solscan.io/token/5bEGE81psoZf5Lxmyjx5HDhmiUq9cHmwD771uV9qYu76?cluster=devnet';

/**
 * $SKR reward rates per completed check-in, indexed by commitment duration (days).
 * Longer commitments earn more $SKR per check-in to incentivise sustained effort.
 * Values in 9-decimal base units. These are sourced from GROVE's reward pool —
 * no new $SKR is minted.
 */
export const SKR_REWARD_PER_CHECKIN_BY_DURATION: Record<number, bigint> = {
  7: 5_000_000_000n,    // 5 SKR per check-in for 7-day commitment
  14: 8_000_000_000n,   // 8 SKR per check-in for 14-day commitment
  21: 10_000_000_000n,  // 10 SKR per check-in for 21-day commitment
  30: 12_000_000_000n,  // 12 SKR per check-in for 30-day commitment
  60: 15_000_000_000n,  // 15 SKR per check-in for 60-day commitment
  90: 20_000_000_000n,  // 20 SKR per check-in for 90-day commitment
};

/** Minimum $SKR balance required to claim rewards (covers ATA creation if needed) */
export const SKR_MIN_CLAIM_BALANCE = 0n;

/** GROVE protocol slash fee percentage (1%) used to buy-back $SKR for reward pool */
export const GROVE_PROTOCOL_FEE_PCT = 1;
