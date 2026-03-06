/**
 * Hook to fetch $SKR balance for the connected wallet.
 */
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { fetchSKRBalance } from '../../services/skr.service';
import { useSKRStore } from '../../stores/skr.store';
import { useWalletStore } from '../../stores/wallet.store';
import type { SKRBalance } from '../../types/skr.types';

/**
 * Fetches and caches the $SKR SPL token balance for the connected wallet.
 * @returns SKRBalance and query state
 */
export function useSKRBalance(): {
  balance: SKRBalance | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
} {
  const walletAddress = useWalletStore((s) => s.walletAddress);
  const { balance, setBalance, setLoadingBalance, setBalanceError } = useSKRStore();

  const query = useQuery({
    queryKey: ['skr-balance', walletAddress],
    queryFn: async () => {
      if (!walletAddress) throw new Error('Wallet not connected');
      return fetchSKRBalance(walletAddress);
    },
    enabled: !!walletAddress,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (query.isLoading) setLoadingBalance(true);
    if (query.error) setBalanceError((query.error as Error).message);
    if (query.data) setBalance(query.data);
  }, [query.isLoading, query.error, query.data, setLoadingBalance, setBalanceError, setBalance]);

  return {
    balance,
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}
