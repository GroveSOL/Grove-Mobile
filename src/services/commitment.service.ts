/**
 * Commitment service for GROVE.
 * Handles CRUD operations for commitments in Supabase.
 */
import { supabase } from './supabase';
import type { Commitment } from '../types/commitment.types';
import { CommitmentStatus } from '../types/commitment.types';

/**
 * Map a Supabase row to a typed Commitment object.
 */
function rowToCommitment(row: {
  id: string;
  on_chain_address: string;
  creator: string;
  title: string;
  description: string;
  category: string;
  frequency: string;
  duration_days: number;
  start_date: string;
  end_date: string;
  check_in_deadline_hour: number;
  stake_sol: string;
  stake_usdc: string;
  total_stake_usd_equivalent: number;
  slash_destination: string;
  charity_address: string | null;
  slash_percent_per_miss: number;
  pod_size: number;
  required_approvals: number;
  status: string;
  total_check_ins_required: number;
  completed_check_ins: number;
  missed_check_ins: number;
  current_streak: number;
  longest_streak: number;
  skr_reward_per_checkin: string;
  pending_skr_reward: string;
  proof_requirements: string;
  created_at: string;
}): Commitment {
  return {
    id: row.id,
    onChainAddress: row.on_chain_address,
    creator: row.creator,
    title: row.title,
    description: row.description,
    category: row.category as Commitment['category'],
    frequency: row.frequency as Commitment['frequency'],
    durationDays: row.duration_days as Commitment['durationDays'],
    startDate: row.start_date,
    endDate: row.end_date,
    checkInDeadlineHour: row.check_in_deadline_hour,
    stakeSol: BigInt(row.stake_sol),
    stakeUsdc: BigInt(row.stake_usdc),
    totalStakeUsdEquivalent: row.total_stake_usd_equivalent,
    slashDestination: row.slash_destination as Commitment['slashDestination'],
    charityAddress: row.charity_address,
    slashPercentPerMiss: row.slash_percent_per_miss as Commitment['slashPercentPerMiss'],
    podSize: row.pod_size as Commitment['podSize'],
    requiredApprovals: row.required_approvals,
    status: row.status as CommitmentStatus,
    totalCheckInsRequired: row.total_check_ins_required,
    completedCheckIns: row.completed_check_ins,
    missedCheckIns: row.missed_check_ins,
    currentStreak: row.current_streak,
    longestStreak: row.longest_streak,
    skrRewardPerCheckin: BigInt(row.skr_reward_per_checkin),
    pendingSkrReward: BigInt(row.pending_skr_reward),
    proofRequirements: row.proof_requirements,
    createdAt: row.created_at,
  };
}

/**
 * Fetch all commitments for a wallet address.
 * @param wallet - Creator wallet public key (base58)
 */
export async function fetchMyCommitments(wallet: string): Promise<Commitment[]> {
  const { data, error } = await supabase
    .from('commitments')
    .select('*')
    .eq('creator', wallet)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map(rowToCommitment);
}

/**
 * Fetch a single commitment by ID.
 * @param id - Commitment UUID
 */
export async function fetchCommitment(id: string): Promise<Commitment> {
  const { data, error } = await supabase
    .from('commitments')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw new Error(error.message);
  return rowToCommitment(data);
}

/**
 * Create a new commitment record in Supabase.
 * @param commitment - Commitment data (without id and createdAt)
 */
export async function createCommitmentRecord(
  commitment: Omit<Commitment, 'id' | 'createdAt'>,
): Promise<Commitment> {
  const { data, error } = await supabase
    .from('commitments')
    .insert({
      on_chain_address: commitment.onChainAddress,
      creator: commitment.creator,
      title: commitment.title,
      description: commitment.description,
      category: commitment.category,
      frequency: commitment.frequency,
      duration_days: commitment.durationDays,
      start_date: commitment.startDate,
      end_date: commitment.endDate,
      check_in_deadline_hour: commitment.checkInDeadlineHour,
      stake_sol: commitment.stakeSol.toString(),
      stake_usdc: commitment.stakeUsdc.toString(),
      total_stake_usd_equivalent: commitment.totalStakeUsdEquivalent,
      slash_destination: commitment.slashDestination,
      charity_address: commitment.charityAddress,
      slash_percent_per_miss: commitment.slashPercentPerMiss,
      pod_size: commitment.podSize,
      required_approvals: commitment.requiredApprovals,
      status: commitment.status,
      total_check_ins_required: commitment.totalCheckInsRequired,
      completed_check_ins: commitment.completedCheckIns,
      missed_check_ins: commitment.missedCheckIns,
      current_streak: commitment.currentStreak,
      longest_streak: commitment.longestStreak,
      skr_reward_per_checkin: commitment.skrRewardPerCheckin.toString(),
      pending_skr_reward: commitment.pendingSkrReward.toString(),
      proof_requirements: commitment.proofRequirements,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return rowToCommitment(data);
}

/**
 * Update commitment status.
 * @param id - Commitment UUID
 * @param status - New status
 */
export async function updateCommitmentStatus(
  id: string,
  status: CommitmentStatus,
): Promise<void> {
  const { error } = await supabase
    .from('commitments')
    .update({ status })
    .eq('id', id);

  if (error) throw new Error(error.message);
}
