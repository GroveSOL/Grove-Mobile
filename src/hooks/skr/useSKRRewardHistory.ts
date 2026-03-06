/**
 * Hook to fetch $SKR reward history for the connected wallet.
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../services/supabase';
import { useSKRStore } from '../../stores/skr.store';
import { useWalletStore } from '../../stores/wallet.store';
import type { SKRRewardEntry } from '../../types/skr.types';

/**
 * Fetches all $SKR reward entries (claimed and unclaimed) for the connected wallet.
 */
export function useSKRRewardHistory(): {
  history: SKRRewardEntry[];
  totalEarned: bigint;
  totalClaimed: bigint;
  isLoading: boolean;
  error: Error | null;
} {
  const walletAddress = useWalletStore((s) => s.walletAddress);
  const { rewardHistory, setRewardHistory } = useSKRStore();

  const query = useQuery({
    queryKey: ['skr-rewards-history', walletAddress],
    queryFn: async () => {
      if (!walletAddress) throw new Error('Wallet not connected');

      const { data, error } = await supabase
        .from('skr_reward_entries')
        .select('*')
        .eq('wallet', walletAddress)
        .order('earned_at', { ascending: false });

      if (error) throw new Error(error.message);

      const history: SKRRewardEntry[] = (data ?? []).map((row) => ({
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

      setRewardHistory(history);
      return history;
    },
    enabled: !!walletAddress,
    staleTime: 60_000,
  });

  const totalEarned = rewardHistory.reduce((acc, r) => acc + r.amountSKR, 0n);
  const totalClaimed = rewardHistory
    .filter((r) => r.claimed)
    .reduce((acc, r) => acc + r.amountSKR, 0n);

  return {
    history: rewardHistory,
    totalEarned,
    totalClaimed,
    isLoading: query.isLoading,
    error: query.error as Error | null,
  };
}
