/**
 * useCheckIn — submit a daily check-in with proof media.
 *
 * State machine:
 *   idle → uploading → building_tx → signing → confirming → success | error
 *
 * Flow:
 *  1. Validate commitment status, today's window, and no duplicate submission
 *  2. Upload proof to Supabase Storage (with 0-100 progress)
 *  3. Build on-chain CheckIn instruction
 *  4. Sign via Seed Vault / MWA (fallback to @solana/kit when unavailable)
 *  5. On confirmed: update Supabase, trigger pod notifications, update cache
 */
import { useCallback, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { PublicKey } from '@solana/web3.js';
import { buildCheckInTransaction } from '../../program/instructions/checkIn';
import { uploadProofMedia } from '../../services/storage.service';
import { supabase } from '../../services/supabase';
import { useWalletStore } from '../../stores/wallet.store';
import { CommitmentStatus } from '../../types/commitment.types';
import type { Commitment } from '../../types/commitment.types';
import {
  getMobileWalletErrorMessage,
} from '../../utils/mobileWalletErrors';
import { signAndSendTransactionWithWalletFallback } from '../../services/walletGateway.service';

export type CheckInState =
  | 'idle'
  | 'uploading'
  | 'building_tx'
  | 'signing'
  | 'confirming'
  | 'success'
  | 'error';

export interface CheckInError {
  code:
  | 'NOT_ACTIVE'
  | 'OUTSIDE_WINDOW'
  | 'ALREADY_SUBMITTED'
  | 'UPLOAD_FAILED'
  | 'TX_FAILED'
  | 'DB_ERROR'
  | 'WALLET_NOT_CONNECTED';
  message: string;
}

export interface SubmitCheckInInput {
  commitment: Commitment;
  proofUri: string;
  mediaType: 'photo' | 'video';
  note?: string | undefined;
}


export interface UseCheckInResult {
  /**
   * Submit a check-in with proof media.
   */
  submitCheckIn: (input: SubmitCheckInInput) => Promise<void>;
  /** Upload progress 0–100 */
  uploadProgress: number;
  checkInState: CheckInState;
  error: CheckInError | null;
  /** Reset back to idle */
  reset: () => void;
}

/**
 * Hook for the daily check-in flow with full state machine.
 */
export function useCheckIn(): UseCheckInResult {
  const queryClient = useQueryClient();
  const walletAddress = useWalletStore((s) => s.walletAddress);

  const [checkInState, setCheckInState] = useState<CheckInState>('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<CheckInError | null>(null);
  const aborted = useRef(false);

  const reset = useCallback(() => {
    setCheckInState('idle');
    setUploadProgress(0);
    setError(null);
    aborted.current = false;
  }, []);

  const submitCheckIn = useCallback(
    async ({ commitment, proofUri, mediaType, note }: SubmitCheckInInput): Promise<void> => {
      aborted.current = false;
      setError(null);

      // ── 1. Validations ────────────────────────────────────────────────────

      if (!walletAddress) {
        setError({ code: 'WALLET_NOT_CONNECTED', message: 'Wallet not connected' });
        setCheckInState('error');
        return;
      }

      if (commitment.status !== CommitmentStatus.ACTIVE) {
        setError({ code: 'NOT_ACTIVE', message: 'Commitment is not active' });
        setCheckInState('error');
        return;
      }

      // Check if today's window is still open
      const now = new Date();
      const todayDeadline = new Date();
      todayDeadline.setUTCHours(commitment.checkInDeadlineHour, 59, 59, 999);
      if (now > todayDeadline) {
        setError({ code: 'OUTSIDE_WINDOW', message: 'Check-in window has closed for today' });
        setCheckInState('error');
        return;
      }

      // Check for existing submission today
      const todayStart = new Date();
      todayStart.setUTCHours(0, 0, 0, 0);
      const { data: existing } = await supabase
        .from('check_in_records')
        .select('id, status')
        .eq('commitment_id', commitment.id)
        .eq('creator', walletAddress)
        .gte('scheduled_date', todayStart.toISOString())
        .in('status', ['SUBMITTED', 'APPROVED'])
        .maybeSingle();

      if (existing) {
        setError({ code: 'ALREADY_SUBMITTED', message: 'Already checked in today' });
        setCheckInState('error');
        return;
      }

      // ── 2. Create pending record ──────────────────────────────────────────

      setCheckInState('uploading');
      setUploadProgress(0);

      const verificationDeadline = new Date(
        Date.now() + 24 * 60 * 60 * 1000,
      ).toISOString();

      const checkInNumber = commitment.completedCheckIns + 1;

      const { data: pendingRecord, error: insertError } = await supabase
        .from('check_in_records')
        .insert({
          on_chain_address: '',
          commitment_id: commitment.id,
          commitment_address: commitment.onChainAddress,
          creator: walletAddress,
          check_in_number: checkInNumber,
          scheduled_date: new Date().toISOString(),
          submitted_at: null,
          proof_media_uri: null,
          proof_media_type: null,
          proof_note: note?.trim() ?? null,
          status: 'PENDING',
          approvals_received: 0,
          rejections_received: 0,
          verification_deadline: verificationDeadline,
          tx_signature: null,
        })
        .select()
        .single();

      if (insertError || !pendingRecord) {
        setError({ code: 'DB_ERROR', message: insertError?.message ?? 'Failed to create check-in record' });
        setCheckInState('error');
        return;
      }

      // ── 3. Upload proof media ─────────────────────────────────────────────

      let proofUrl: string;
      try {
        proofUrl = await uploadProofMedia(
          commitment.id,
          pendingRecord.id,
          {
            localUri: proofUri,
            remoteUri: null,
            type: mediaType,
            sizeBytes: 0,
            durationSeconds: null,
            width: null,
            height: null,
            capturedAt: new Date().toISOString(),
          },
          (pct) => setUploadProgress(pct),
        );
      } catch (err) {
        setError({
          code: 'UPLOAD_FAILED',
          message: err instanceof Error ? err.message : 'Upload failed',
        });
        setCheckInState('error');
        // Clean up pending record
        await supabase.from('check_in_records').delete().eq('id', pendingRecord.id);
        return;
      }

      // ── 4. Build transaction ──────────────────────────────────────────────

      setCheckInState('building_tx');

      // ── 5. Sign via wallet (Seed Vault/MWA, fallback to @solana/kit) ─────

      setCheckInState('signing');
      let txSignature = '';
      try {
        const tx = await buildCheckInTransaction({
          creator: new PublicKey(walletAddress),
          commitmentAddress: new PublicKey(commitment.onChainAddress),
          checkInNumber,
          proofUri: proofUrl,
        });
        const result = await signAndSendTransactionWithWalletFallback(tx);
        txSignature = result.signature;
      } catch (err) {
        setError({
          code: 'TX_FAILED',
          message: getMobileWalletErrorMessage(err, 'Transaction failed'),
        });
        setCheckInState('error');
        await supabase.from('check_in_records').delete().eq('id', pendingRecord.id);
        return;
      }

      // ── 6. Confirm: update Supabase record ───────────────────────────────

      setCheckInState('confirming');

      const { error: updateError } = await supabase
        .from('check_in_records')
        .update({
          proof_media_uri: proofUrl,
          proof_media_type: mediaType,
          submitted_at: new Date().toISOString(),
          status: 'SUBMITTED',
          tx_signature: txSignature,
        })
        .eq('id', pendingRecord.id);

      if (updateError) {
        setError({ code: 'DB_ERROR', message: updateError.message });
        setCheckInState('error');
        return;
      }

      // ── 7. Trigger pod notifications ─────────────────────────────────────

      supabase.functions
        .invoke('pod-notifications', {
          body: {
            type: 'new_check_in',
            checkInRecordId: pendingRecord.id,
            commitmentId: commitment.id,
          },
        })
        .catch(() => {
          // Non-critical: notification failure should not block success state
        });

      // ── 8. Invalidate caches ──────────────────────────────────────────────

      void queryClient.invalidateQueries({ queryKey: ['commitment', commitment.id] });
      void queryClient.invalidateQueries({ queryKey: ['commitments'] });

      setCheckInState('success');
    },
    [walletAddress, queryClient],
  );

  return { submitCheckIn, uploadProgress, checkInState, error, reset };
}
