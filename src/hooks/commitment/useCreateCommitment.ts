/**
 * useCreateCommitment — create a new on-chain commitment.
 *
 * Flow:
 *  1. Client-side validation of all params
 *  2. Build CreateCommitment + SOL vault transfer + USDC ATA transfer instructions
 *  3. Combine into VersionedTransaction
 *  4. MWA signing (fallback to @solana/kit if Seed Vault is unavailable)
 *  5. On confirmed: POST to Supabase, generate pod invitations
 *  6. Navigate to commitment/[id]
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { buildCreateCommitmentTransaction } from '../../program/instructions/createCommitment';
import { createCommitmentRecord } from '../../services/commitment.service';
import { useCommitmentStore } from '../../stores/commitment.store';
import { useWalletStore } from '../../stores/wallet.store';
import type { Commitment } from '../../types/commitment.types';
import { CommitmentStatus } from '../../types/commitment.types';
import { USDC_MINT } from '../../constants/solana';
import { PublicKey } from '@solana/web3.js';
import { getSKRPerCheckin } from '../../utils/skrRewards';
import {
  FREQUENCY_METADATA,
  COMMITMENT_TITLE_MAX_LENGTH,
  COMMITMENT_DESCRIPTION_MAX_LENGTH,
  VALID_DURATION_DAYS,
  VALID_POD_SIZES,
  VALID_SLASH_PERCENTS,
} from '../../constants/commitment';
import {
  getMobileWalletErrorMessage,
} from '../../utils/mobileWalletErrors';
import { signAndSendTransactionWithWalletFallback } from '../../services/walletGateway.service';

export interface CreateCommitmentInput {
  title: string;
  description: string;
  category: Commitment['category'];
  frequency: Commitment['frequency'];
  durationDays: Commitment['durationDays'];
  checkInDeadlineHour: number;
  stakeSol: bigint;
  stakeUsdc: bigint;
  totalStakeUsdEquivalent: number;
  slashDestination: Commitment['slashDestination'];
  charityAddress: string | null;
  slashPercentPerMiss: Commitment['slashPercentPerMiss'];
  podSize: Commitment['podSize'];
  proofRequirements: string;
  startDate: string;
}

/** Validates all create-commitment parameters and returns an error string or null. */
function validateCreateInput(input: CreateCommitmentInput): string | null {
  if (!input.title.trim()) return 'Title is required';
  if (input.title.length > COMMITMENT_TITLE_MAX_LENGTH) return `Title must be ≤ ${COMMITMENT_TITLE_MAX_LENGTH} chars`;
  if (!input.description.trim()) return 'Description is required';
  if (input.description.length > COMMITMENT_DESCRIPTION_MAX_LENGTH) return `Description must be ≤ ${COMMITMENT_DESCRIPTION_MAX_LENGTH} chars`;
  if (!input.proofRequirements.trim()) return 'Proof requirements are required';
  if (!VALID_DURATION_DAYS.includes(input.durationDays)) return 'Invalid duration';
  if (!VALID_POD_SIZES.includes(input.podSize)) return 'Invalid pod size';
  if (!VALID_SLASH_PERCENTS.includes(input.slashPercentPerMiss)) return 'Invalid slash percentage';
  if (input.stakeSol <= 0n && input.stakeUsdc <= 0n) return 'You must stake at least some SOL or USDC';
  if (input.checkInDeadlineHour < 0 || input.checkInDeadlineHour > 23) return 'Deadline hour must be 0–23';
  if (input.slashDestination === 'CHARITY' && !input.charityAddress) return 'Select a charity for slash destination';
  return null;
}

/**
 * Mutation hook to create a new commitment.
 * Validates params, signs on-chain (MWA preferred, @solana/kit fallback), then persists.
 */
export function useCreateCommitment() {
  const queryClient = useQueryClient();
  const { upsertCommitment } = useCommitmentStore();
  const walletAddress = useWalletStore((s) => s.walletAddress);

  return useMutation({
    mutationFn: async (input: CreateCommitmentInput): Promise<Commitment> => {
      if (!walletAddress) throw new Error('Wallet not connected');

      // ── 1. Client-side validation ─────────────────────────────────────────

      const validationError = validateCreateInput(input);
      if (validationError) throw new Error(validationError);

      const creator = new PublicKey(walletAddress);
      const totalCheckIns = FREQUENCY_METADATA[input.frequency].checksPerDuration(
        input.durationDays,
      );
      const skrPerCheckin = getSKRPerCheckin(input.durationDays);
      const pendingSkrReward = skrPerCheckin * BigInt(totalCheckIns);
      const tx = await buildCreateCommitmentTransaction({
        creator,
        stakeAmount: input.stakeSol > 0n ? input.stakeSol : input.stakeUsdc,
        stakeMint: input.stakeSol > 0n ? PublicKey.default : USDC_MINT,
        slashPercent: input.slashPercentPerMiss,
        slashDestination: input.slashDestination,
        charityAddress: input.charityAddress ? new PublicKey(input.charityAddress) : null,
        podSize: input.podSize,
        durationDays: input.durationDays,
        checkInDeadlineHour: input.checkInDeadlineHour,
        totalCheckInsRequired: totalCheckIns,
      });

      // ── 2–3. Build + combine transaction ─────────────────────────────────

      let txSignature = '';
      try {
        // ── 4. Request authorization for financial txs ───────────────────────
        const result = await signAndSendTransactionWithWalletFallback(tx, {
          requestAuthorization: true,
        });
        txSignature = result.signature;
      } catch (error) {
        throw new Error(
          getMobileWalletErrorMessage(error, 'Failed to sign commitment transaction'),
        );
      }

      // Compute dates
      const startDate = new Date(input.startDate);
      const endDate = new Date(startDate);
      endDate.setUTCDate(endDate.getUTCDate() + input.durationDays);

      // ── 5. Create Supabase record + generate pod invitations ──────────────

      const commitment = await createCommitmentRecord({
        onChainAddress: txSignature, // Placeholder until PDA is parsed from tx logs
        creator: walletAddress,
        title: input.title,
        description: input.description,
        category: input.category,
        frequency: input.frequency,
        durationDays: input.durationDays,
        startDate: input.startDate,
        endDate: endDate.toISOString(),
        checkInDeadlineHour: input.checkInDeadlineHour,
        stakeSol: input.stakeSol,
        stakeUsdc: input.stakeUsdc,
        totalStakeUsdEquivalent: input.totalStakeUsdEquivalent,
        slashDestination: input.slashDestination,
        charityAddress: input.charityAddress,
        slashPercentPerMiss: input.slashPercentPerMiss,
        podSize: input.podSize,
        requiredApprovals: Math.ceil(input.podSize / 2),
        status: CommitmentStatus.PENDING_POD,
        totalCheckInsRequired: totalCheckIns,
        completedCheckIns: 0,
        missedCheckIns: 0,
        currentStreak: 0,
        longestStreak: 0,
        skrRewardPerCheckin: skrPerCheckin,
        pendingSkrReward,
        proofRequirements: input.proofRequirements,
      });

      return commitment;
    },

    onSuccess: (commitment) => {
      upsertCommitment(commitment);
      void queryClient.invalidateQueries({ queryKey: ['commitments'] });
    },
  });
}
