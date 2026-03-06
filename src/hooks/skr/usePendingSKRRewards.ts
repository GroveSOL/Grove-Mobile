/**
 * Hook to fetch pending $SKR rewards owed to the connected wallet from GROVE.
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../services/supabase';
import { useSKRStore } from '../../stores/skr.store';
import { useWalletStore } from '../../stores/wallet.store';
import type { SKRRewardEntry } from '../../types/skr.types';

/**
 * Fetches unclaimed $SKR reward entries for the connected wallet.
 */
export function usePendingSKRRewards(): {
  pendingRewards: SKRRewardEntry[];
  totalPending: bigint;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
} {
  const walletAddress = useWalletStore((s) => s.walletAddress);
  const { pendingRewards, setPendingRewards } = useSKRStore();

  const query = useQuery({
    queryKey: ['skr-rewards-pending', walletAddress],
    queryFn: async () => {
      if (!walletAddress) throw new Error('Wallet not connected');

      const { data, error } = await supabase
        .from('skr_reward_entries')
        .select('*')
        .eq('wallet', walletAddress)
        .eq('claimed', false)
        .order('earned_at', { ascending: false });

      if (error) throw new Error(error.message);

      const rewards: SKRRewardEntry[] = (data ?? []).map((row) => ({
        id: row.id,
        wallet: row.wallet,
        amountSKR: BigInt(row.amount_skr),
        commitmentId: row.commitment_id,
        commitmentTitle: row.commitment_title,
        source: row.source as SKRRewardEntry['source'],

        txSignature: row.tx_signature,
        earnedAt: row.earned_at,
        claimed: row.claimed,
      }));

      setPendingRewards(rewards);
      return rewards;
    },
    enabled: !!walletAddress,
    staleTime: 30_000,
  });

  const totalPending = pendingRewards.reduce((acc, r) => acc + r.amountSKR, 0n);

  return {
    pendingRewards,
    totalPending,
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}
