/**
 * Hook to compute and display a pod member's trust score, plus daily stats.
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../services/supabase';
import { useWalletStore } from '../../stores/wallet.store';
import type { TrustScoreBreakdown } from '../../types/pod.types';

/**
 * Fetches the trust score breakdown and daily verification stats for a pod member.
 * @param memberWallet - Pod member's wallet public key (base58)
 */
export function useTrustScore(memberWallet: string): {
  breakdown: TrustScoreBreakdown | null;
  /** Numeric trust score 0–100 (null if not loaded) */
  trustScore: number | null;
  /** Verifications completed today by this wallet */
  verifiedToday: number;
  /** Pending verifications (from store) */
  pendingCount: number;
  isLoading: boolean;
  error: Error | null;
} {
  const walletAddress = useWalletStore((s) => s.walletAddress);

  const query = useQuery({
    queryKey: ['trust-score', memberWallet],
    queryFn: async (): Promise<TrustScoreBreakdown> => {
      const { data, error } = await supabase
        .from('pod_members')
        .select('member_wallet, trust_score, total_verifications, correct_verifications')
        .eq('member_wallet', memberWallet);

      if (error) throw new Error(error.message);

      const totalVotes = (data ?? []).reduce((acc, r) => acc + r.total_verifications, 0);
      const correctVotes = (data ?? []).reduce((acc, r) => acc + r.correct_verifications, 0);
      const avgScore =
        (data ?? []).length > 0
          ? (data ?? []).reduce((acc, r) => acc + r.trust_score, 0) / (data ?? []).length
          : 0;

      return {
        memberWallet,
        currentScore: Math.round(avgScore),
        totalVotes,
        correctVotes,
        missedVotes: 0,
        averageResponseTimeMs: 0,
        recentAccuracy: totalVotes > 0 ? (correctVotes / totalVotes) * 100 : 0,
      };
    },
    staleTime: 60_000,
    enabled: !!memberWallet,
  });

  // Today's verifications count
  const todayQuery = useQuery({
    queryKey: ['verified-today', walletAddress],
    queryFn: async (): Promise<number> => {
      if (!walletAddress) return 0;
      const todayStart = new Date();
      todayStart.setUTCHours(0, 0, 0, 0);
      const { count } = await supabase
        .from('verification_votes')
        .select('id', { count: 'exact', head: true })
        .eq('voter', walletAddress)
        .gte('voted_at', todayStart.toISOString());
      return count ?? 0;
    },
    staleTime: 30_000,
    enabled: !!walletAddress,
  });

  // Pending verifications count — check_in_records submitted in user's pods that they haven't voted on
  const pendingQuery = useQuery({
    queryKey: ['pending-count', walletAddress],
    queryFn: async (): Promise<number> => {
      if (!walletAddress) return 0;
      // Get user's pod memberships
      const { data: memberships } = await supabase
        .from('pod_members')
        .select('commitment_id')
        .eq('member_wallet', walletAddress);
      if (!memberships || memberships.length === 0) return 0;
      const commitmentIds = memberships.map((m) => m.commitment_id);

      // Count SUBMITTED check-ins in those pods not created by this wallet
      const { count } = await supabase
        .from('check_in_records')
        .select('id', { count: 'exact', head: true })
        .in('commitment_id', commitmentIds)
        .neq('creator', walletAddress)
        .eq('status', 'SUBMITTED')
        .gt('verification_deadline', new Date().toISOString());
      return count ?? 0;
    },
    staleTime: 30_000,
    enabled: !!walletAddress,
  });

  return {
    breakdown: query.data ?? null,
    trustScore: query.data?.currentScore ?? null,
    verifiedToday: todayQuery.data ?? 0,
    pendingCount: pendingQuery.data ?? 0,
    isLoading: query.isLoading,
    error: query.error as Error | null,
  };
}
