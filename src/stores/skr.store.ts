/**
 * $SKR balance and reward pool cache store for GROVE.
 */
import { create } from 'zustand';
import type { SKRBalance, SKRRewardEntry, SKRPriceData } from '../types/skr.types';

interface SKRState {
  /** Cached $SKR balance for the connected wallet */
  balance: SKRBalance | null;
  /** Live $SKR price data */
  priceData: SKRPriceData | null;
  /** Pending reward entries not yet claimed */
  pendingRewards: SKRRewardEntry[];
  /** Historical reward entries */
  rewardHistory: SKRRewardEntry[];
  isLoadingBalance: boolean;
  isLoadingRewards: boolean;
  balanceError: string | null;
  setBalance: (balance: SKRBalance) => void;
  setPriceData: (priceData: SKRPriceData) => void;
  setPendingRewards: (rewards: SKRRewardEntry[]) => void;
  setRewardHistory: (history: SKRRewardEntry[]) => void;
  markRewardClaimed: (rewardId: string, txSignature: string) => void;
  setLoadingBalance: (isLoading: boolean) => void;
  setLoadingRewards: (isLoading: boolean) => void;
  setBalanceError: (error: string | null) => void;
}

/** Zustand store for $SKR balance and reward state */
export const useSKRStore = create<SKRState>((set) => ({
  balance: null,
  priceData: null,
  pendingRewards: [],
  rewardHistory: [],
  isLoadingBalance: false,
  isLoadingRewards: false,
  balanceError: null,

  setBalance: (balance) => set({ balance, isLoadingBalance: false, balanceError: null }),

  setPriceData: (priceData) => set({ priceData }),

  setPendingRewards: (pendingRewards) => set({ pendingRewards, isLoadingRewards: false }),

  setRewardHistory: (rewardHistory) => set({ rewardHistory }),

  markRewardClaimed: (rewardId, txSignature) =>
    set((state) => ({
      pendingRewards: state.pendingRewards.filter((r) => r.id !== rewardId),
      rewardHistory: state.rewardHistory.map((r) =>
        r.id === rewardId ? { ...r, claimed: true, txSignature } : r,
      ),
    })),

  setLoadingBalance: (isLoadingBalance) => set({ isLoadingBalance }),

  setLoadingRewards: (isLoadingRewards) => set({ isLoadingRewards }),

  setBalanceError: (balanceError) => set({ balanceError, isLoadingBalance: false }),
}));
