/**
 * Hook to fetch the timeline of check-in records for a commitment.
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../services/supabase';
import type { CheckInRecord } from '../../types/commitment.types';
import { CheckInStatus } from '../../types/commitment.types';

/**
 * Fetches all check-in records for a commitment, ordered by check-in number.
 * @param commitmentId - Commitment UUID
 */
export function useCommitmentTimeline(commitmentId: string): {
  records: CheckInRecord[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
} {
  const query = useQuery({
    queryKey: ['commitment-timeline', commitmentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('check_in_records')
        .select('*')
        .eq('commitment_id', commitmentId)
        .order('check_in_number', { ascending: true });

      if (error) throw new Error(error.message);

      return (data ?? []).map((row) => ({
        id: row.id,
        onChainAddress: row.on_chain_address,
        commitmentId: row.commitment_id,
        commitmentAddress: row.commitment_address,
        creator: row.creator,
        checkInNumber: row.check_in_number,
        scheduledDate: row.scheduled_date,
        submittedAt: row.submitted_at,
        proofMediaUri: row.proof_media_uri,
        proofMediaType: row.proof_media_type as 'photo' | 'video' | null,
        proofNote: row.proof_note,
        status: row.status as CheckInStatus,
        approvalsReceived: row.approvals_received,
        rejectionsReceived: row.rejections_received,
        verificationDeadline: row.verification_deadline,
        txSignature: row.tx_signature,
      })) satisfies CheckInRecord[];

    },
    staleTime: 15_000,
  });

  return {
    records: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}
