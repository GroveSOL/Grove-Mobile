/**
 * Hook to fetch and manage pod members and verifications.
 */
import { useQuery } from '@tanstack/react-query';
import { fetchPodMembers } from '../../services/pod.service';
import { usePodStore } from '../../stores/pod.store';
import type { PodMember } from '../../types/pod.types';

/**
 * Fetches pod members for a commitment.
 * @param commitmentId - Commitment UUID
 */
export function usePod(commitmentId: string): {
  members: PodMember[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
} {
  const { podMembersByCommitment, setPodMembers } = usePodStore();

  const query = useQuery({
    queryKey: ['pod-members', commitmentId],
    queryFn: async () => {
      const members = await fetchPodMembers(commitmentId);
      setPodMembers(commitmentId, members);
      return members;
    },
    staleTime: 30_000,
  });

  const members = podMembersByCommitment[commitmentId] ?? [];

  return {
    members,
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}
