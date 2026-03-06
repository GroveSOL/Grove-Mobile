/**
 * Wallet state store for GROVE.
 * Manages connected wallet state using Zustand.
 */
import { create } from 'zustand';
import type { PublicKey } from '@solana/web3.js';

export type WalletProvider = 'mwa' | 'solana-kit';

interface WalletState {
  /** Connected wallet public key, null if not connected */
  publicKey: PublicKey | null;
  /** Base58 string of the connected wallet, null if not connected */
  walletAddress: string | null;
  /** Active wallet integration provider */
  walletProvider: WalletProvider | null;
  /** Whether a wallet connection is in progress */
  isConnecting: boolean;
  /** Last wallet connection error */
  connectionError: string | null;
  /** Set the connected wallet */
  setWallet: (publicKey: PublicKey, walletProvider?: WalletProvider) => void;
  /** Clear the wallet connection */
  clearWallet: () => void;
  /** Set the connecting state */
  setConnecting: (isConnecting: boolean) => void;
  /** Set a connection error */
  setConnectionError: (error: string | null) => void;
}

/** Zustand store for wallet connection state */
export const useWalletStore = create<WalletState>((set) => ({
  publicKey: null,
  walletAddress: null,
  walletProvider: null,
  isConnecting: false,
  connectionError: null,

  setWallet: (publicKey, walletProvider = 'solana-kit') =>
    set({
      publicKey,
      walletAddress: publicKey.toBase58(),
      walletProvider,
      isConnecting: false,
      connectionError: null,
    }),

  clearWallet: () =>
    set({
      publicKey: null,
      walletAddress: null,
      walletProvider: null,
      isConnecting: false,
      connectionError: null,
    }),

  setConnecting: (isConnecting) => set({ isConnecting }),

  setConnectionError: (connectionError) => set({ connectionError, isConnecting: false }),
}));
