/**
 * useVerifyCheckIn — submit an approve / reject vote on a pod member's check-in.
 *
 * Pre-flight validations:
 *  1. Signer is a PodMember of the commitment and NOT the creator
 *  2. check_in_record.status === 'SUBMITTED'
 *  3. clock < verification_deadline
 *  4. No existing vote from this wallet for this record
 */
import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { PublicKey } from '@solana/web3.js';
import { buildVerifyCheckInTransaction } from '../../program/instructions/verifyCheckIn';
import { supabase } from '../../services/supabase';
import { usePodStore } from '../../stores/pod.store';
import { useWalletStore } from '../../stores/wallet.store';
import {
  getMobileWalletErrorMessage,
} from '../../utils/mobileWalletErrors';
import { signAndSendTransactionWithWalletFallback } from '../../services/walletGateway.service';

export interface VerifyCheckInInput {
  checkInRecordId: string;
  checkInRecordAddress: string;
  commitmentAddress: string;
  approve: boolean;
  rejectionReason: string | null;
}

export type VerifyState = 'idle' | 'pending' | 'success' | 'error';

export interface UseVerifyCheckInResult {
  verify: (input: VerifyCheckInInput) => Promise<void>;
  verifyState: VerifyState;
  error: string | null;
  reset: () => void;
}

/**
 * Hook to submit an approve/reject vote on a pod check-in with full pre-flight validation.
 */
export function useVerifyCheckIn(): UseVerifyCheckInResult {
  const queryClient = useQueryClient();
  const walletAddress = useWalletStore((s) => s.walletAddress);
  const { removeVerification } = usePodStore();

  const [verifyState, setVerifyState] = useState<VerifyState>('idle');
  const [error, setError] = useState<string | null>(null);

  const reset = useCallback(() => {
    setVerifyState('idle');
    setError(null);
  }, []);

  const verify = useCallback(
    async (input: VerifyCheckInInput): Promise<void> => {
      if (!walletAddress) {
        setError('Wallet not connected');
        setVerifyState('error');
        return;
      }

      setVerifyState('pending');
      setError(null);

      // ── Validation 1: signer is a pod member and NOT the creator ─────────

      const { data: checkInRecord, error: recordError } = await supabase
        .from('check_in_records')
        .select('status, creator, commitment_id, verification_deadline')
        .eq('id', input.checkInRecordId)
        .single();

      if (recordError || !checkInRecord) {
        setError('Check-in record not found');
        setVerifyState('error');
        return;
      }

      if (checkInRecord.creator === walletAddress) {
        setError('You cannot verify your own check-in');
        setVerifyState('error');
        return;
      }

      const { data: podMember } = await supabase
        .from('pod_members')
        .select('id')
        .eq('commitment_id', checkInRecord.commitment_id)
        .eq('member_wallet', walletAddress)
        .maybeSingle();

      if (!podMember) {
        setError('You are not a member of this pod');
        setVerifyState('error');
        return;
      }

      // ── Validation 2: record status must be SUBMITTED ─────────────────────

      if (checkInRecord.status !== 'SUBMITTED') {
        setError(`Check-in is not pending verification (status: ${checkInRecord.status})`);
        setVerifyState('error');
        return;
      }

      // ── Validation 3: voting window still open ────────────────────────────

      if (new Date() > new Date(checkInRecord.verification_deadline)) {
        setError('Verification deadline has passed');
        setVerifyState('error');
        return;
      }

      // ── Validation 4: no existing vote ───────────────────────────────────

      const { data: existingVote } = await supabase
        .from('verification_votes')
        .select('id')
        .eq('check_in_record_id', input.checkInRecordId)
        .eq('voter', walletAddress)
        .maybeSingle();

      if (existingVote) {
        setError('You have already voted on this check-in');
        setVerifyState('error');
        return;
      }

      // ── Sign via wallet (Seed Vault/MWA, fallback to @solana/kit) ───────

      let txSignature = '';
      try {
        const tx = await buildVerifyCheckInTransaction({
          voter: new PublicKey(walletAddress),
          commitmentAddress: new PublicKey(input.commitmentAddress),
          checkInRecordAddress: new PublicKey(input.checkInRecordAddress),
          approve: input.approve,
        });
        const result = await signAndSendTransactionWithWalletFallback(tx);
        txSignature = result.signature;
      } catch (err) {
        setError(
          getMobileWalletErrorMessage(err, 'Transaction failed'),
        );
        setVerifyState('error');
        return;
      }

      // ── Record vote in Supabase ───────────────────────────────────────────

      const { error: voteError } = await supabase.from('verification_votes').insert({
        check_in_record_id: input.checkInRecordId,
        voter: walletAddress,
        vote: input.approve ? 'APPROVE' : 'REJECT',
        rejection_reason: input.rejectionReason,
        tx_signature: txSignature,
        voted_at: new Date().toISOString(),
      });

      if (voteError) {
        setError(voteError.message);
        setVerifyState('error');
        return;
      }

      // ── Optimistic update ─────────────────────────────────────────────────

      removeVerification(input.checkInRecordId);
      void queryClient.invalidateQueries({ queryKey: ['pending-verifications'] });

      setVerifyState('success');
    },
    [walletAddress, queryClient, removeVerification],
  );

  return { verify, verifyState, error, reset };
}
