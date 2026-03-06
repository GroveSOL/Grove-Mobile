/**
 * $SKR balance detail screen.
 *
 * Layout:
 * - Header: "$SKR Balance" + live price in USD
 * - Large harvest-gold balance card with USD value
 * - "Official Solana Mobile Seeker token" + contract address (tap to copy)
 * - Earnings breakdown (completions vs pod verification)
 * - SKRRewardEntry history FlatList
 * - Stake $SKR CTA
 */
import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  SafeAreaView,
  Pressable,
  Linking,
  Clipboard,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SKRStakingCTA } from '../../src/components/skr/SKRStakingCTA';
import { useSKRBalance } from '../../src/hooks/skr/useSKRBalance';
import { useSKRPrice } from '../../src/hooks/skr/useSKRPrice';
import { useSKRRewardHistory } from '../../src/hooks/skr/useSKRRewardHistory';
import {
  SKR_EXPLORER_URL,
  SKR_TOKEN_NAME,
  SKR_TOKEN_SYMBOL,
  SKR_MINT,
} from '../../src/constants/skr';
import type { SKRRewardEntry } from '../../src/types/skr.types';

const MINT_ADDRESS = SKR_MINT.toBase58();
const MINT_TRUNCATED = `${MINT_ADDRESS.slice(0, 8)}...${MINT_ADDRESS.slice(-6)}`;

/** A single row in the reward history list */
function RewardHistoryRow({ item }: { item: SKRRewardEntry }): React.JSX.Element {
  const skrAmount = (Number(item.amountSKR) / 1e9).toFixed(2);
  const isCompletion = item.source === 'commitment_completion';
  const date = new Date(item.earnedAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  return (
    <View className="flex-row items-center py-3 border-b border-border-subtle">
      {/* Source badge */}
      <View
        className={`rounded-grove-sm px-2 py-1 mr-3 ${
          isCompletion ? 'bg-grove-primary/10' : 'bg-harvest-gold/10'
        }`}
      >
        <Text
          className={`text-xs font-semibold ${
            isCompletion ? 'text-grove-primary' : 'text-harvest-gold'
          }`}
        >
          {isCompletion ? '🏆 Complete' : '🤝 Pod'}
        </Text>
      </View>

      {/* Details */}
      <View className="flex-1">
        <Text className="text-stone-text text-sm font-medium" numberOfLines={1}>
          {item.commitmentTitle}
        </Text>
        <Text className="text-stone-muted text-xs mt-0.5">{date}</Text>
      </View>

      {/* Amount + claimed status */}
      <View className="items-end">
        <Text className="text-harvest-gold font-bold font-mono">{skrAmount} $SKR</Text>
        {item.claimed ? (
          <Text className="text-grove-primary text-xs">Claimed ✓</Text>
        ) : (
          <Text className="text-harvest-bright text-xs">Pending</Text>
        )}
      </View>
    </View>
  );
}

/** $SKR balance + earning history screen */
export default function SKRBalanceScreen(): React.JSX.Element {
  const router = useRouter();
  const { balance, isLoading: balanceLoading } = useSKRBalance();
  const { priceData } = useSKRPrice();
  const { history, totalEarned, totalClaimed, isLoading: historyLoading } = useSKRRewardHistory();

  const rawBalance = balance?.rawBalance ?? 0n;
  const skrDisplay = (Number(rawBalance) / 1e9).toFixed(2);
  const usdValue =
    priceData ? (Number(rawBalance) / 1e9) * priceData.priceUsd : null;
  const priceDisplay = priceData
    ? `$${priceData.priceUsd.toFixed(4)} USD`
    : 'Loading price…';

  const completionEarned = history
    .filter((r) => r.source === 'commitment_completion')
    .reduce((acc, r) => acc + r.amountSKR, 0n);
  const podEarned = history
    .filter((r) => r.source === 'pod_verification_bonus')
    .reduce((acc, r) => acc + r.amountSKR, 0n);

  const handleCopyAddress = useCallback(() => {
    Clipboard.setString(MINT_ADDRESS);
    Alert.alert('Copied', 'Contract address copied to clipboard.');
  }, []);

  const renderHeader = () => (
    <>
      {/* Balance card */}
      <View className="bg-harvest-gold/10 border border-harvest-gold/40 rounded-grove p-5 mb-4 items-center">
        <Text className="text-stone-muted text-xs mb-1 uppercase tracking-widest">
          Your $SKR Balance
        </Text>
        {balanceLoading ? (
          <ActivityIndicator color="#D97706" />
        ) : (
          <>
            <Text className="text-harvest-gold font-bold text-4xl font-mono mb-1">
              {skrDisplay} {SKR_TOKEN_SYMBOL}
            </Text>
            {usdValue !== null && (
              <Text className="text-stone-muted text-sm">
                ${usdValue.toFixed(2)} at current price
              </Text>
            )}
          </>
        )}

        {/* Token info */}
        <View className="mt-4 pt-4 border-t border-harvest-gold/20 w-full">
          <Text className="text-stone-muted text-xs text-center mb-1">
            {SKR_TOKEN_NAME} · Official Solana Mobile Seeker Token
          </Text>
          <Pressable onPress={handleCopyAddress} className="items-center">
            <Text className="text-stone-faint text-xs font-mono">
              {MINT_TRUNCATED} (tap to copy)
            </Text>
          </Pressable>
          <Pressable
            className="items-center mt-1"
            onPress={() => void Linking.openURL(SKR_EXPLORER_URL)}
          >
            <Text className="text-harvest-gold text-xs">View on Solscan →</Text>
          </Pressable>
        </View>
      </View>

      {/* Earnings breakdown */}
      <View className="bg-bg-moss rounded-grove p-4 mb-4 border border-border-subtle">
        <Text className="text-stone-text font-semibold mb-3">
          Earned from GROVE
        </Text>
        <View className="flex-row mb-2">
          <View className="flex-1">
            <Text className="text-stone-muted text-xs">Total Earned</Text>
            <Text className="text-harvest-gold font-bold font-mono">
              {(Number(totalEarned) / 1e9).toFixed(2)} {SKR_TOKEN_SYMBOL}
            </Text>
          </View>
          <View className="flex-1 items-end">
            <Text className="text-stone-muted text-xs">Total Claimed</Text>
            <Text className="text-grove-primary font-bold font-mono">
              {(Number(totalClaimed) / 1e9).toFixed(2)} {SKR_TOKEN_SYMBOL}
            </Text>
          </View>
        </View>
        <View className="flex-row pt-2 border-t border-border-subtle">
          <View className="flex-1">
            <Text className="text-stone-muted text-xs">From completions</Text>
            <Text className="text-stone-text font-mono text-sm">
              {(Number(completionEarned) / 1e9).toFixed(2)} SKR
            </Text>
          </View>
          <View className="flex-1 items-end">
            <Text className="text-stone-muted text-xs">From pod votes</Text>
            <Text className="text-stone-text font-mono text-sm">
              {(Number(podEarned) / 1e9).toFixed(2)} SKR
            </Text>
          </View>
        </View>
        <Text className="text-stone-faint text-xs mt-2">
          Rewards transferred from GROVE reward pool — no new $SKR minted.
        </Text>
      </View>

      {/* Section heading */}
      <Text className="text-stone-text font-semibold text-base mb-2">
        Reward History
      </Text>
    </>
  );

  const renderFooter = () => (
    <View className="mt-6">
      <SKRStakingCTA />
    </View>
  );

  const renderEmpty = () => (
    <View className="py-10 items-center">
      <Text className="text-3xl mb-2">🌱</Text>
      <Text className="text-stone-muted text-sm text-center">
        Complete commitments to start earning $SKR rewards.
      </Text>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-bg-bark">
      {/* Header */}
      <View className="flex-row items-center justify-between px-6 pt-4 pb-2">
        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => router.back()} accessibilityRole="button">
            <Text className="text-grove-primary text-xl">←</Text>
          </Pressable>
          <Text className="text-stone-text text-xl font-bold">
            ${SKR_TOKEN_SYMBOL} Balance
          </Text>
        </View>
        <Text className="text-harvest-gold text-sm font-mono">{priceDisplay}</Text>
      </View>

      <FlatList
        data={history}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <RewardHistoryRow item={item} />}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={historyLoading ? null : renderEmpty}
        ListFooterComponent={renderFooter}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

