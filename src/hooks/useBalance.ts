/**
 * Hook to fetch SOL, USDC, and $SKR balances for the connected wallet.
 */
import { useQuery } from '@tanstack/react-query';
import { PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getAssociatedTokenAddress, getAccount } from '@solana/spl-token';
import { heliusConnection } from '../services/helius';
import { USDC_MINT } from '../constants/solana';
import { SKR_MINT } from '../constants/skr';
import { useWalletStore } from '../stores/wallet.store';

export interface AllBalances {
  solLamports: bigint;
  solDisplay: string;
  usdcUnits: bigint;
  usdcDisplay: string;
  skrUnits: bigint;
  skrDisplay: string;
}

/**
 * Fetches SOL, USDC, and $SKR balances for the connected wallet.
 */
export function useBalance(): {
  balances: AllBalances | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
} {
  const walletAddress = useWalletStore((s) => s.walletAddress);

  const query = useQuery({
    queryKey: ['balances', walletAddress],
    queryFn: async (): Promise<AllBalances> => {
      if (!walletAddress) throw new Error('Wallet not connected');
      const pubkey = new PublicKey(walletAddress);

      // Fetch SOL balance
      const solLamports = BigInt(await heliusConnection.getBalance(pubkey));

      // Fetch USDC balance
      let usdcUnits = 0n;
      try {
        const usdcATA = await getAssociatedTokenAddress(USDC_MINT, pubkey);
        const usdcAccount = await getAccount(heliusConnection, usdcATA);
        usdcUnits = usdcAccount.amount;
      } catch {
        usdcUnits = 0n;
      }

      // Fetch $SKR balance
      let skrUnits = 0n;
      try {
        const skrATA = await getAssociatedTokenAddress(SKR_MINT, pubkey);
        const skrAccount = await getAccount(heliusConnection, skrATA);
        skrUnits = skrAccount.amount;
      } catch {
        skrUnits = 0n;
      }

      const solDisplay = (Number(solLamports) / LAMPORTS_PER_SOL).toFixed(4);
      const usdcDisplay = (Number(usdcUnits) / 1_000_000).toFixed(2);
      const skrDisplay = (Number(skrUnits) / 1_000_000_000).toFixed(2);

      return {
        solLamports,
        solDisplay,
        usdcUnits,
        usdcDisplay,
        skrUnits,
        skrDisplay,
      };
    },
    enabled: !!walletAddress,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  return {
    balances: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}
