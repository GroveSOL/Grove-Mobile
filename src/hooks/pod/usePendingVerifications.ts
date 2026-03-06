/**
 * usePendingVerifications — fetch and subscribe to pending check-in verifications.
 *
 * - Queries Supabase for SUBMITTED records in the user's pod memberships
 * - Filters to records where the user hasn't voted yet
 * - Sorts by verification_deadline ASC (most urgent first)
 * - Subscribes to Supabase Realtime for live updates
 */
import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchPendingVerifications } from '../../services/pod.service';
import { supabase } from '../../services/supabase';
import { usePodStore } from '../../stores/pod.store';
import { useWalletStore } from '../../stores/wallet.store';
import type { PendingVerification } from '../../types/pod.types';

/**
 * Fetches all pending check-in verifications for the connected user.
 * Subscribes to Realtime for instant updates when new check-ins are submitted.
 */
export function usePendingVerifications(): {
  verifications: PendingVerification[];
  urgentCount: number;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
} {
  const walletAddress = useWalletStore((s) => s.walletAddress);
  const { pendingVerifications, pendingVerificationIds, setPendingVerifications } = usePodStore();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['pending-verifications', walletAddress],
    queryFn: async () => {
      if (!walletAddress) throw new Error('Wallet not connected');
      const verifications = await fetchPendingVerifications(walletAddress);
      setPendingVerifications(verifications);
      return verifications;
    },
    enabled: !!walletAddress,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  // ── Supabase Realtime subscription ────────────────────────────────────────

  useEffect(() => {
    if (!walletAddress) return;

    const channel = supabase
      .channel('pending-verifications-rt')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'check_in_records',
          filter: `status=eq.SUBMITTED`,
        },
        () => {
          // A new check-in was submitted — re-fetch to see if it's in our pods
          void queryClient.invalidateQueries({
            queryKey: ['pending-verifications', walletAddress],
          });
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'check_in_records',
        },
        () => {
          void queryClient.invalidateQueries({
            queryKey: ['pending-verifications', walletAddress],
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [walletAddress, queryClient]);

  const orderedVerifications = pendingVerificationIds
    .map((id) => pendingVerifications[id])
    .filter((v): v is NonNullable<typeof v> => v !== undefined);

  const urgentCount = orderedVerifications.filter((v) => v.isUrgent).length;

  return {
    verifications: orderedVerifications,
    urgentCount,
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}
