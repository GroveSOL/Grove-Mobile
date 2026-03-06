/**
 * Hook to manage wallet connection via Solana Mobile Wallet Adapter.
 */
import { useCallback } from 'react';
import { useWalletStore } from '../stores/wallet.store';
import {
  getMobileWalletErrorMessage,
} from '../utils/mobileWalletErrors';
import { connectWalletWithFallback } from '../services/walletGateway.service';

/**
 * Provides wallet connection, disconnection, and state for the connected wallet.
 */
export function useWallet() {
  const { publicKey, walletAddress, walletProvider, isConnecting, connectionError, setWallet, clearWallet, setConnecting, setConnectionError } =
    useWalletStore();

  /**
   * Connect a wallet via Solana Mobile Wallet Adapter.
   */
  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      const result = await connectWalletWithFallback();
      setWallet(result.publicKey, result.walletProvider);
    } catch (error) {
      setConnectionError(getMobileWalletErrorMessage(error, 'Failed to connect wallet'));
    }
  }, [setConnecting, setWallet, setConnectionError]);

  /**
   * Disconnect the current wallet.
   */
  const disconnect = useCallback(() => {
    clearWallet();
  }, [clearWallet]);

  return {
    publicKey,
    walletAddress,
    walletProvider,
    isConnected: !!publicKey,
    isConnecting,
    connectionError,
    connect,
    disconnect,
  };
}
