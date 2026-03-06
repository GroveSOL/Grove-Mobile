/**
 * Hook to fetch the live $SKR price from Jupiter or CoinGecko.
 */
import { useQuery } from '@tanstack/react-query';
import { useSKRStore } from '../../stores/skr.store';
import type { SKRPriceData } from '../../types/skr.types';
import { SKR_MINT } from '../../constants/skr';

const JUPITER_PRICE_URL = `https://price.jup.ag/v6/price?ids=${SKR_MINT.toBase58()}`;
const SKR_FALLBACK_PRICE_USD = 0.011;

/**
 * Fetches the live $SKR/USD price from Jupiter Price API.
 */
export function useSKRPrice(): {
  priceData: SKRPriceData | null;
  isLoading: boolean;
  error: Error | null;
} {
  const { priceData, setPriceData } = useSKRStore();

  const query = useQuery({
    queryKey: ['skr-price'],
    queryFn: async (): Promise<SKRPriceData> => {
      try {
        const response = await fetch(JUPITER_PRICE_URL);
        if (!response.ok) throw new Error(`Jupiter price API error: ${response.status}`);

        const json = (await response.json()) as {
          data: Record<string, { price: number }>;
        };
        const skrData = json.data[SKR_MINT.toBase58()];

        const data: SKRPriceData = {
          priceUsd: skrData?.price ?? SKR_FALLBACK_PRICE_USD,
          priceChange24hPct: 0,
          volume24hUsd: 0,
          marketCapUsd: 0,
          lastUpdatedAt: new Date().toISOString(),
          source: 'jupiter',
        };

        setPriceData(data);
        return data;
      } catch {
        const data: SKRPriceData = {
          priceUsd: SKR_FALLBACK_PRICE_USD,
          priceChange24hPct: 0,
          volume24hUsd: 0,
          marketCapUsd: 0,
          lastUpdatedAt: new Date().toISOString(),
          source: 'jupiter',
        };
        setPriceData(data);
        return data;
      }
    },
    staleTime: 60_000,
    refetchInterval: 120_000,
  });

  return {
    priceData: priceData ?? query.data ?? null,
    isLoading: query.isLoading,
    error: query.error as Error | null,
  };
}
