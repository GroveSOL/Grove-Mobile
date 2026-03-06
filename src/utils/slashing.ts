/**
 * Slash calculation utilities for GROVE.
 * Computes how much stake is slashed per missed check-in.
 * All amounts are bigint — no floating point.
 */

import type { SlashPercent } from '../types/commitment.types';

/**
 * Compute the slash amount for a single missed check-in.
 * @param stakeAmount - Current remaining stake in base units (bigint)
 * @param slashPercent - Percentage to slash (5 | 10 | 20 | 50 | 100)
 * @returns Amount to slash in the same base units
 */
export function computeSlashAmount(stakeAmount: bigint, slashPercent: SlashPercent): bigint {
  return (stakeAmount * BigInt(slashPercent)) / 100n;
}

/**
 * Compute remaining stake after N misses.
 * @param initialStake - Initial stake in base units (bigint)
 * @param slashPercent - Percentage slashed per miss
 * @param missCount - Number of missed check-ins
 */
export function computeRemainingStake(
  initialStake: bigint,
  slashPercent: SlashPercent,
  missCount: number,
): bigint {
  let remaining = initialStake;
  for (let i = 0; i < missCount; i++) {
    remaining -= computeSlashAmount(remaining, slashPercent);
  }
  return remaining;
}

/**
 * Compute how many misses it takes to lose the entire stake.
 * Returns null for 100% slash (1 miss is enough).
 * @param slashPercent - Percentage slashed per miss
 */
export function missesToFullSlash(slashPercent: SlashPercent): number | null {
  if (slashPercent === 100) return 1;
  // Find n such that (1 - slashPercent/100)^n < 0.001 (threshold)
  const retainRate = 1 - slashPercent / 100;
  let misses = 0;
  let remaining = 1.0;
  while (remaining >= 0.001 && misses < 1000) {
    remaining *= retainRate;
    misses++;
  }
  return misses;
}

/**
 * Compute the GROVE protocol fee amount (1%) from a slash amount.
 * This fee is used to buy $SKR on Jupiter for the reward pool.
 * @param slashAmount - The full slash amount in base units (bigint)
 */
export function computeProtocolFee(slashAmount: bigint): bigint {
  return slashAmount / 100n;
}

/**
 * Compute the amount distributed to each pod member from a slash.
 * The protocol fee is deducted first, then the remainder is split evenly.
 * @param slashAmount - Total slash amount in base units (bigint)
 * @param podSize - Number of pod members (excluding slashed member)
 */
export function computePodSharePerMember(slashAmount: bigint, podSize: number): bigint {
  const protocolFee = computeProtocolFee(slashAmount);
  const distributable = slashAmount - protocolFee;
  return distributable / BigInt(podSize);
}

/**
 * Determine the slash risk level based on current misses and commitment config.
 */
export type SlashRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

/**
 * Calculate the current slash risk level for a commitment.
 * @param completedCheckIns - Number of completed check-ins
 * @param totalRequired - Total check-ins required for completion
 * @param missedCheckIns - Number of missed check-ins
 * @param slashPercent - Slash percentage per miss
 */
export function getSlashRiskLevel(
  totalRequired: number,
  missedCheckIns: number,
  slashPercent: SlashPercent,
): SlashRiskLevel {

  const missRate = totalRequired > 0 ? missedCheckIns / totalRequired : 0;
  if (slashPercent === 100 && missedCheckIns > 0) return 'CRITICAL';
  if (missRate >= 0.2 || slashPercent >= 50) return 'HIGH';
  if (missRate >= 0.1 || slashPercent >= 20) return 'MEDIUM';
  return 'LOW';
}
