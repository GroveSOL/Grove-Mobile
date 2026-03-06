/**
 * App entry point — redirects to onboarding or main tabs based on wallet state.
 */
import React from 'react';
import { Redirect } from 'expo-router';
import { useWalletStore } from '../src/stores/wallet.store';

/** Routes to main tabs if wallet is connected, otherwise to onboarding */
export default function Index(): React.JSX.Element {
  const walletAddress = useWalletStore((s) => s.walletAddress);

  if (!walletAddress) {
    return <Redirect href="/onboard" />;
  }

  return <Redirect href="/grove" />;
}
