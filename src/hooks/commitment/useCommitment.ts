/**
 * Hook to fetch a single commitment by ID, plus today's check-in record.
 */
import { useQuery } from '@tanstack/react-query';
import { fetchCommitment } from '../../services/commitment.service';
import { supabase } from '../../services/supabase';
import { useWalletStore } from '../../stores/wallet.store';
import type { Commitment, CheckInRecord } from '../../types/commitment.types';

/**
 * Fetches a single commitment by ID and today's check-in record for the wallet.
 * @param id - Commitment UUID
 * @returns Commitment data, today's check-in record, and query state
 */
export function useCommitment(id: string): {
  commitment: Commitment | undefined;
  todaysCheckIn: CheckInRecord | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
} {
  const walletAddress = useWalletStore((s) => s.walletAddress);

  const commitmentQuery = useQuery({
    queryKey: ['commitment', id],
    queryFn: () => fetchCommitment(id),
    staleTime: 15_000,
    refetchInterval: 30_000,
    enabled: !!id,
  });

  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  const checkInQuery = useQuery({
    queryKey: ['checkin-today', id, walletAddress],
    queryFn: async (): Promise<CheckInRecord | undefined> => {
      if (!walletAddress || !id) return undefined;
      const { data } = await supabase
        .from('check_in_records')
        .select('*')
        .eq('commitment_id', id)
        .eq('creator', walletAddress)
        .gte('scheduled_date', todayStart.toISOString())
        .order('submitted_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!data) return undefined;
      return {
        id: data.id,
        onChainAddress: data.on_chain_address,
        commitmentId: data.commitment_id,
        commitmentAddress: data.commitment_address,
        creator: data.creator,
        checkInNumber: data.check_in_number,
        scheduledDate: data.scheduled_date,
        submittedAt: data.submitted_at,
        proofMediaUri: data.proof_media_uri,
        proofMediaType: data.proof_media_type as 'photo' | 'video' | null,
        proofNote: data.proof_note,
        status: data.status as CheckInRecord['status'],
        approvalsReceived: data.approvals_received,
        rejectionsReceived: data.rejections_received,
        verificationDeadline: data.verification_deadline,
        txSignature: data.tx_signature,
      };
    },

    staleTime: 10_000,
    refetchInterval: 20_000,
    enabled: !!walletAddress && !!id,
  });

  const refetch = () => {
    void commitmentQuery.refetch();
    void checkInQuery.refetch();
  };

  return {
    commitment: commitmentQuery.data,
    todaysCheckIn: checkInQuery.data,
    isLoading: commitmentQuery.isLoading,
    error: commitmentQuery.error as Error | null,
    refetch,
  };
}
