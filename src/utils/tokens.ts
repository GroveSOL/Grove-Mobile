/**
 * Token math utilities for GROVE.
 * All token amounts are bigint. Only convert to number for display.
 */

import { PublicKey } from '@solana/web3.js';
import { SKR_DECIMALS, SKR_MINT } from '../constants/skr';

const SOL_DECIMALS = 9;
const USDC_DECIMALS = 6;
const SPL_TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey(
  'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
);

// ── SOL ──────────────────────────────────────────────────────────────────────

/**
 * Convert a number SOL amount to lamports bigint.
 * @param sol - SOL as a decimal number, e.g. 0.5
 */
export function toLamports(sol: number): bigint {
  const str = sol.toFixed(SOL_DECIMALS);
  return solToLamports(str);
}

/**
 * Convert lamports bigint to a SOL number (for display only).
 * @param lamports - SOL in lamports
 */
export function fromLamports(lamports: bigint): number {
  return Number(lamports) / 10 ** SOL_DECIMALS;
}

/**
 * Format a bigint lamport amount to a SOL display string with ◎ prefix.
 * @param lamports - SOL amount in lamports (bigint)
 * @param dp - Decimal places (default 4)
 */
export function formatSOL(lamports: bigint, dp = 4): string {
  return `◎ ${formatSol(lamports, dp)}`;
}

/**
 * Format a bigint lamport amount to a SOL display string (no prefix).
 * @param lamports - SOL amount in lamports (bigint)
 * @param decimals - Number of decimal places to display (default 4)
 */
export function formatSol(lamports: bigint, decimals = 4): string {
  const divisor = 10n ** BigInt(SOL_DECIMALS);
  const whole = lamports / divisor;
  const fraction = lamports % divisor;
  const fractionStr = fraction.toString().padStart(SOL_DECIMALS, '0').slice(0, decimals);
  return `${whole.toString()}.${fractionStr}`;
}

/**
 * Convert a human-readable SOL amount string to lamports bigint.
 * @param sol - SOL amount as decimal string, e.g. "1.5"
 */
export function solToLamports(sol: string): bigint {
  const [whole = '0', fraction = ''] = sol.split('.');
  const paddedFraction = fraction.padEnd(SOL_DECIMALS, '0').slice(0, SOL_DECIMALS);
  return BigInt(whole) * 10n ** BigInt(SOL_DECIMALS) + BigInt(paddedFraction);
}

// ── USDC ─────────────────────────────────────────────────────────────────────

/**
 * Convert a number USDC amount to 6-decimal bigint.
 * @param amount - USDC as a decimal number, e.g. 5.00
 */
export function toUSDCDecimals(amount: number): bigint {
  const str = amount.toFixed(USDC_DECIMALS);
  return usdcToUnits(str);
}

/**
 * Convert a 6-decimal USDC bigint to a number (for display only).
 * @param raw - USDC in 6-decimal units
 */
export function fromUSDCDecimals(raw: bigint): number {
  return Number(raw) / 10 ** USDC_DECIMALS;
}

/**
 * Format a bigint USDC amount (6-decimal) to a "$X.XX" display string.
 * @param raw - USDC amount in 6-decimal units (bigint)
 * @param dp - Decimal places (default 2)
 */
export function formatUSDC(raw: bigint, dp = 2): string {
  return `$${formatUsdc(raw, dp)}`;
}

/**
 * Format a bigint USDC amount (6-decimal) to a display string (no prefix).
 * @param usdcUnits - USDC amount in 6-decimal units (bigint)
 * @param decimals - Number of decimal places to display (default 2)
 */
export function formatUsdc(usdcUnits: bigint, decimals = 2): string {
  const divisor = 10n ** BigInt(USDC_DECIMALS);
  const whole = usdcUnits / divisor;
  const fraction = usdcUnits % divisor;
  const fractionStr = fraction.toString().padStart(USDC_DECIMALS, '0').slice(0, decimals);
  return `${whole.toString()}.${fractionStr}`;
}

/**
 * Convert a human-readable USDC amount string to 6-decimal bigint.
 * @param usdc - USDC amount as decimal string, e.g. "10.00"
 */
export function usdcToUnits(usdc: string): bigint {
  const [whole = '0', fraction = ''] = usdc.split('.');
  const paddedFraction = fraction.padEnd(USDC_DECIMALS, '0').slice(0, USDC_DECIMALS);
  return BigInt(whole) * 10n ** BigInt(USDC_DECIMALS) + BigInt(paddedFraction);
}

// ── $SKR ─────────────────────────────────────────────────────────────────────

/**
 * Convert a number $SKR amount to 9-decimal bigint.
 * @param amount - SKR as a decimal number, e.g. 1.0
 */
export function toSKRDecimals(amount: number): bigint {
  const str = amount.toFixed(SKR_DECIMALS);
  return skrToUnits(str);
}

/**
 * Convert a 9-decimal $SKR bigint to a number (for display only).
 * @param raw - $SKR in 9-decimal units
 */
export function fromSKRDecimals(raw: bigint): number {
  return Number(raw) / 10 ** SKR_DECIMALS;
}

/**
 * Format a bigint $SKR amount (9-decimal) to "X.XX $SKR" display string.
 * @param skrUnits - $SKR amount in 9-decimal units (bigint)
 * @param dp - Decimal places (default 2)
 */
export function formatSKR(skrUnits: bigint, dp = 2): string {
  const divisor = 10n ** BigInt(SKR_DECIMALS);
  const whole = skrUnits / divisor;
  const fraction = skrUnits % divisor;
  const fractionStr = fraction.toString().padStart(SKR_DECIMALS, '0').slice(0, dp);
  return `${whole.toString()}.${fractionStr} $SKR`;
}

/**
 * Format a bigint $SKR amount as a compact display string for small spaces.
 * @param raw - $SKR amount in 9-decimal units (bigint)
 */
export function formatSKRCompact(raw: bigint): string {
  const value = fromSKRDecimals(raw);
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K $SKR`;
  }
  return `${value.toFixed(1)} $SKR`;
}

/**
 * Convert a human-readable SKR amount string to 9-decimal bigint.
 * @param skr - SKR amount as decimal string, e.g. "100"
 */
export function skrToUnits(skr: string): bigint {
  const [whole = '0', fraction = ''] = skr.split('.');
  const paddedFraction = fraction.padEnd(SKR_DECIMALS, '0').slice(0, SKR_DECIMALS);
  return BigInt(whole) * 10n ** BigInt(SKR_DECIMALS) + BigInt(paddedFraction);
}

// ── Percent math ──────────────────────────────────────────────────────────────

/**
 * Multiply a bigint amount by a percent value using integer arithmetic.
 * Uses 4 decimal places of precision (percent * 100 basis points).
 * @param amount - Token amount in base units
 * @param percent - Percent value, e.g. 10 for 10%
 * @example mulPercent(1_000_000_000n, 10) // 10% of 1 SOL = 0.1 SOL in lamports
 */
export function mulPercent(amount: bigint, percent: number): bigint {
  return (amount * BigInt(Math.round(percent * 100))) / 10000n;
}

/**
 * Calculate remaining stake after N missed check-ins with a given slash percent.
 * Result is capped at 0n (cannot go negative).
 * @param original - Original staked amount in base units (bigint)
 * @param missedCount - Number of missed check-ins
 * @param slashPercent - Slash percent per miss (e.g. 10 for 10%)
 */
export function calculateRemainingStake(
  original: bigint,
  missedCount: number,
  slashPercent: number,
): bigint {
  let remaining = original;
  for (let i = 0; i < missedCount; i++) {
    const slash = mulPercent(remaining, slashPercent);
    remaining = remaining - slash;
    if (remaining <= 0n) return 0n;
  }
  return remaining < 0n ? 0n : remaining;
}

// ── ATA helpers ───────────────────────────────────────────────────────────────

/**
 * Derive the Associated Token Account (ATA) address for $SKR for a given wallet.
 * Uses the official SPL Token library — no hardcoded derivation.
 * @param wallet - Owner wallet PublicKey
 * @returns The ATA public key (synchronous, no RPC call)
 */
export function getSKRATA(wallet: PublicKey): PublicKey {
  const [ata] = PublicKey.findProgramAddressSync(
    [wallet.toBuffer(), SPL_TOKEN_PROGRAM_ID.toBuffer(), SKR_MINT.toBuffer()],
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );
  return ata;
}

// ── USD conversion helpers ────────────────────────────────────────────────────

/**
 * Compute the USD value of a SOL amount.
 * @param lamports - SOL amount in lamports (bigint)
 * @param solPriceUsd - Current SOL price in USD
 */
export function solToUsd(lamports: bigint, solPriceUsd: number): number {
  const solAmount = Number(lamports) / 10 ** SOL_DECIMALS;
  return solAmount * solPriceUsd;
}

/**
 * Compute the USD value of a USDC amount.
 * @param usdcUnits - USDC amount in 6-decimal units (bigint)
 */
export function usdcToUsd(usdcUnits: bigint): number {
  return Number(usdcUnits) / 10 ** USDC_DECIMALS;
}

/**
 * Compute the USD value of a $SKR amount.
 * @param skrUnits - $SKR amount in 9-decimal units (bigint)
 * @param skrPriceUsd - Current $SKR price in USD
 */
export function skrToUsd(skrUnits: bigint, skrPriceUsd: number): number {
  const skrAmount = Number(skrUnits) / 10 ** SKR_DECIMALS;
  return skrAmount * skrPriceUsd;
}
