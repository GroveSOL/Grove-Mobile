/**
 * Hook to fetch and subscribe to the connected wallet's commitments.
 */
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { fetchMyCommitments } from '../../services/commitment.service';
import { useCommitmentStore } from '../../stores/commitment.store';
import { useWalletStore } from '../../stores/wallet.store';

/**
 * Fetches all commitments for the connected wallet and keeps the store in sync.
 * @returns Query state with commitments array
 */
export function useMyCommitments() {
  const walletAddress = useWalletStore((s) => s.walletAddress);
  const { setCommitments, setLoading, setError, commitments, commitmentIds } =
    useCommitmentStore();

  const query = useQuery({
    queryKey: ['commitments', walletAddress],
    queryFn: async () => {
      if (!walletAddress) throw new Error('Wallet not connected');
      return fetchMyCommitments(walletAddress);
    },
    enabled: !!walletAddress,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (query.isLoading) setLoading(true);
    if (query.error) setError((query.error as Error).message);
    if (query.data) setCommitments(query.data);
  }, [query.isLoading, query.error, query.data, setLoading, setError, setCommitments]);

  const orderedCommitments = commitmentIds
    .map((id) => commitments[id])
    .filter((c): c is NonNullable<typeof c> => c !== undefined);

  return {
    commitments: orderedCommitments,
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}
