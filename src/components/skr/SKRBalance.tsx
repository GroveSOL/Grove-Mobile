/**
 * SKRBalance — displays the connected wallet's $SKR balance with USD equivalent.
 */
import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { useSKRBalance } from '../../hooks/skr/useSKRBalance';
import { useSKRPrice } from '../../hooks/skr/useSKRPrice';
import { SKR_TOKEN_SYMBOL } from '../../constants/skr';

interface SKRBalanceProps {
  /** Show USD value below the $SKR amount */
  showUsdValue?: boolean;
  /** Compact mode: single line display */
  compact?: boolean;
}

/**
 * Displays the user's $SKR balance fetched from the Solana SPL token account.
 * $SKR is the official Seeker token — mint: SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3
 */
export function SKRBalance({ showUsdValue = true, compact = false }: SKRBalanceProps): React.JSX.Element {
  const { balance, isLoading } = useSKRBalance();
  const { priceData } = useSKRPrice();

  const usdValue =
    balance && priceData
      ? (Number(balance.rawBalance) / 1e9) * priceData.priceUsd
      : null;

  if (isLoading) {
    return (
      <View className="items-center justify-center p-2">
        <ActivityIndicator size="small" color="#A78BFA" />
      </View>
    );
  }

  if (compact) {
    return (
      <View className="flex-row items-center gap-1">
        <Text className="text-grove-skr font-semibold text-sm">
          {balance?.displayBalance ?? `0.00 ${SKR_TOKEN_SYMBOL}`}
        </Text>
      </View>
    );
  }

  return (
    <View className="bg-grove-card rounded-grove p-4 items-center">
      <Text className="text-grove-textMuted text-xs mb-1">{SKR_TOKEN_SYMBOL} Balance</Text>
      <Text className="text-grove-skr text-3xl font-bold">
        {balance?.displayBalance ?? `0.00 ${SKR_TOKEN_SYMBOL}`}
      </Text>
      {showUsdValue && usdValue !== null && (
        <Text className="text-grove-textSecondary text-sm mt-1">
          ≈ ${usdValue.toFixed(2)} USD
        </Text>
      )}
    </View>
  );
}
