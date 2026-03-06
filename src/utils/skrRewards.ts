/**
 * $SKR reward calculation helpers for GROVE.
 * Calculates how much $SKR a user earns from their commitment pool.
 * GROVE does NOT run its own staking/emission program — it transfers from its reward pool.
 */

import { SKR_REWARD_PER_CHECKIN_BY_DURATION } from '../constants/skr';
import type { CommitmentDurationDays } from '../types/commitment.types';

/**
 * Compute total $SKR reward for completing all check-ins in a commitment.
 * @param durationDays - Duration of the commitment in days
 * @param totalCheckIns - Total number of check-ins required
 * @returns Total $SKR reward in 9-decimal base units
 */
export function computeTotalSKRReward(
  durationDays: CommitmentDurationDays,
  totalCheckIns: number,
): bigint {
  const perCheckin = SKR_REWARD_PER_CHECKIN_BY_DURATION[durationDays] ?? 0n;
  return perCheckin * BigInt(totalCheckIns);
}

/**
 * Compute $SKR reward per check-in for a given commitment duration.
 * @param durationDays - Duration of the commitment in days
 * @returns $SKR per check-in in 9-decimal base units
 */
export function getSKRPerCheckin(durationDays: CommitmentDurationDays): bigint {
  return SKR_REWARD_PER_CHECKIN_BY_DURATION[durationDays] ?? 0n;
}

/**
 * Compute $SKR earned so far based on completed check-ins.
 * @param durationDays - Duration of the commitment
 * @param completedCheckIns - Number of check-ins completed so far
 * @returns $SKR earned so far in 9-decimal base units
 */
export function computeEarnedSKR(
  durationDays: CommitmentDurationDays,
  completedCheckIns: number,
): bigint {
  const perCheckin = SKR_REWARD_PER_CHECKIN_BY_DURATION[durationDays] ?? 0n;
  return perCheckin * BigInt(completedCheckIns);
}

/**
 * Compute the pending $SKR claimable on commitment completion.
 * Only paid out when ALL required check-ins are completed successfully.
 * @param durationDays - Duration of the commitment
 * @param totalCheckIns - Total check-ins required
 * @param completedCheckIns - Check-ins completed so far
 * @param missedCheckIns - Check-ins missed so far
 * @returns Pending $SKR if on track for full completion, else 0n
 */
export function computePendingSKRReward(
  durationDays: CommitmentDurationDays,
  totalCheckIns: number,
  completedCheckIns: number,
  missedCheckIns: number,
): bigint {
  if (missedCheckIns > 0) {
    // Any miss forfeits the entire SKR reward for this commitment
    return 0n;
  }
  const perCheckin = SKR_REWARD_PER_CHECKIN_BY_DURATION[durationDays] ?? 0n;
  return perCheckin * BigInt(totalCheckIns - completedCheckIns);
}

/**
 * Check whether a commitment is still eligible for the full $SKR reward.
 * @param missedCheckIns - Number of check-ins missed so far
 */
export function isSKRRewardEligible(missedCheckIns: number): boolean {
  return missedCheckIns === 0;
}
