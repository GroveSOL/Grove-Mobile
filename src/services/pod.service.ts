/**
 * Pod management service for GROVE.
 * Handles pod members, invites, and verification votes in Supabase.
 */
import { supabase } from './supabase';
import type { PodMember, PodInvite, PendingVerification } from '../types/pod.types';

/**
 * Fetch all pod members for a commitment.
 * @param commitmentId - Commitment UUID
 */
export async function fetchPodMembers(commitmentId: string): Promise<PodMember[]> {
  const { data, error } = await supabase
    .from('pod_members')
    .select('*')
    .eq('commitment_id', commitmentId);

  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    id: row.id,
    commitmentId: row.commitment_id,
    memberWallet: row.member_wallet,
    displayName: row.display_name,
    avatarUri: row.avatar_uri,
    role: row.role as PodMember['role'],

    inviteAcceptedAt: row.invite_accepted_at,
    trustScore: row.trust_score,
    totalVerifications: row.total_verifications,
    correctVerifications: row.correct_verifications,
    joinedAt: row.joined_at,
  }));
}

/**
 * Fetch pending verifications for a pod member.
 * @param wallet - Pod member wallet public key (base58)
 */
export async function fetchPendingVerifications(
  wallet: string,
): Promise<PendingVerification[]> {
  const { data, error } = await supabase
    .from('pod_members')
    .select(
      `
      commitment_id,
      commitments!inner(
        id,
        on_chain_address,
        creator,
        title,
        description,
        category,
        frequency,
        duration_days,
        start_date,
        end_date,
        check_in_deadline_hour,
        stake_sol,
        stake_usdc,
        total_stake_usd_equivalent,
        slash_destination,
        charity_address,
        slash_percent_per_miss,
        pod_size,
        required_approvals,
        status,
        total_check_ins_required,
        completed_check_ins,
        missed_check_ins,
        current_streak,
        longest_streak,
        skr_reward_per_checkin,
        pending_skr_reward,
        proof_requirements,
        created_at
      )
    `,
    )
    .eq('member_wallet', wallet)
    .neq('commitments.status', 'COMPLETED');

  if (error) throw new Error(error.message);
  // NOTE: Full PendingVerification construction requires joining check_in_records;
  // this is a simplified placeholder — full implementation via Supabase join.
  return (data ?? []) as unknown as PendingVerification[];
}

/**
 * Fetch all pod invites for a wallet.
 * @param wallet - Invited wallet public key (base58)
 */
export async function fetchPodInvites(wallet: string): Promise<PodInvite[]> {
  const { data, error } = await supabase
    .from('pod_invites')
    .select('*, commitments(*)')
    .eq('invited_wallet', wallet)
    .eq('status', 'PENDING');

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as PodInvite[];
}

/**
 * Accept a pod invite.
 * @param inviteId - Pod invite UUID
 * @param wallet - Accepting wallet public key (base58)
 */
export async function acceptPodInvite(inviteId: string, wallet: string): Promise<void> {
  const { error } = await supabase
    .from('pod_invites')
    .update({ status: 'ACCEPTED' })
    .eq('id', inviteId)
    .eq('invited_wallet', wallet);

  if (error) throw new Error(error.message);
}

/**
 * Decline a pod invite.
 * @param inviteId - Pod invite UUID
 * @param wallet - Declining wallet public key (base58)
 */
export async function declinePodInvite(inviteId: string, wallet: string): Promise<void> {
  const { error } = await supabase
    .from('pod_invites')
    .update({ status: 'DECLINED' })
    .eq('id', inviteId)
    .eq('invited_wallet', wallet);

  if (error) throw new Error(error.message);
}
