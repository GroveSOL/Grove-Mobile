/**
 * Solana network constants for GROVE.
 */
import { PublicKey } from '@solana/web3.js';
import Constants from 'expo-constants';

/** Solana RPC endpoint — Helius enhanced RPC */
export const RPC_ENDPOINT: string =
  (Constants.expoConfig?.extra as Record<string, unknown> | undefined)?.['heliusRpcUrl'] as string ??
  'https://api.devnet.solana.com';

/** GROVE Anchor program ID */
export const GROVE_PROGRAM_ID = new PublicKey(
  (Constants.expoConfig?.extra as Record<string, unknown> | undefined)?.['groveProgramId'] as string ??
  '11111111111111111111111111111111',
);

/** Solana USDC mint address (devnet) */
export const USDC_MINT = new PublicKey('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU');

/** Solana SPL Token program ID */
export const TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');

/** Solana Associated Token Account program ID */
export const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey(
  'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJe1bV',
);

/** System program ID */
export const SYSTEM_PROGRAM_ID = new PublicKey('11111111111111111111111111111111');

/** Lamports per SOL */
export const LAMPORTS_PER_SOL = 1_000_000_000n;

/** Minimum SOL stake (0.1 SOL in lamports) */
export const MIN_STAKE_SOL = 100_000_000n;

/** Maximum SOL stake (10 SOL in lamports) */
export const MAX_STAKE_SOL = 10_000_000_000n;

/** Minimum USDC stake ($1 in 6-decimal units) */
export const MIN_STAKE_USDC = 1_000_000n;

/** Maximum USDC stake ($500 in 6-decimal units) */
export const MAX_STAKE_USDC = 500_000_000n;

/** Commitment PDA seed */
export const COMMITMENT_SEED = 'commitment';

/** Check-in record PDA seed */
export const CHECK_IN_RECORD_SEED = 'check_in_record';

/** Pod member PDA seed */
export const POD_MEMBER_SEED = 'pod_member';

/** Grove reward vault PDA seed */
export const REWARD_VAULT_SEED = 'reward_vault';
