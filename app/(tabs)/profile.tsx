/**
 * Profile tab — stats, $SKR balance, badges, and history.
 */
import React from 'react';
import { View, Text, ScrollView, Pressable, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { useWallet } from '../../src/hooks/useWallet';
import { useMyCommitments } from '../../src/hooks/commitment/useMyCommitments';
import { SKRBalance } from '../../src/components/skr/SKRBalance';
import { SKRStakingCTA } from '../../src/components/skr/SKRStakingCTA';
import { useSKRRewardHistory } from '../../src/hooks/skr/useSKRRewardHistory';
import { truncateAddress } from '../../src/utils/format';
import { CommitmentStatus } from '../../src/types/commitment.types';

/** Profile: stats, $SKR balance, badges, history */
export default function ProfileTab(): React.JSX.Element {
  const router = useRouter();
  const { walletAddress, disconnect } = useWallet();
  const { commitments } = useMyCommitments();
  const { totalEarned, totalClaimed } = useSKRRewardHistory();

  const completedCount = commitments.filter(
    (c) => c.status === CommitmentStatus.COMPLETED,
  ).length;
  const totalCount = commitments.length;

  const pendingUnclaimed = totalEarned - totalClaimed;

  return (
    <SafeAreaView className="flex-1 bg-grove-bg">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-6 pb-32"
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-grove-text text-2xl font-bold pt-4 mb-6">Profile</Text>

        {/* Wallet address */}
        <View className="bg-grove-card rounded-grove p-4 mb-4 border border-grove-border flex-row items-center justify-between">
          <View>
            <Text className="text-grove-textMuted text-xs mb-0.5">Connected wallet</Text>
            <Text className="text-grove-text font-mono text-sm">
              {walletAddress ? truncateAddress(walletAddress, 6, 6) : '—'}
            </Text>
          </View>
          <Pressable
            className="bg-grove-danger/20 rounded-grove-sm px-3 py-1.5 active:opacity-70"
            onPress={disconnect}
            accessibilityRole="button"
          >
            <Text className="text-grove-danger text-sm">Disconnect</Text>
          </Pressable>
        </View>

        {/* $SKR Balance */}
        <SKRBalance showUsdValue />
        <View className="h-4" />

        {/* Stats */}
        <View className="flex-row gap-3 mb-4">
          <View className="flex-1 bg-grove-card rounded-grove p-4 border border-grove-border items-center">
            <Text className="text-grove-primary text-3xl font-bold">{completedCount}</Text>
            <Text className="text-grove-textMuted text-xs mt-1">Completed</Text>
          </View>
          <View className="flex-1 bg-grove-card rounded-grove p-4 border border-grove-border items-center">
            <Text className="text-grove-text text-3xl font-bold">{totalCount}</Text>
            <Text className="text-grove-textMuted text-xs mt-1">Total</Text>
          </View>
          <View className="flex-1 bg-grove-card rounded-grove p-4 border border-grove-border items-center">
            <Text className="text-grove-skr text-2xl font-bold">
              {(Number(totalEarned) / 1e9).toFixed(0)}
            </Text>
            <Text className="text-grove-textMuted text-xs mt-1">SKR Earned</Text>
          </View>
        </View>

        {/* Pending rewards */}
        {pendingUnclaimed > 0n && (
          <Pressable
            className="bg-grove-skr/10 rounded-grove p-4 border border-grove-skr/30 mb-4 active:opacity-80"
            onPress={() => router.push('/skr/rewards')}
          >
            <Text className="text-grove-skr font-semibold">
              {(Number(pendingUnclaimed) / 1e9).toFixed(2)} SKR unclaimed →
            </Text>
            <Text className="text-grove-textMuted text-xs mt-0.5">
              Tap to claim your rewards
            </Text>
          </Pressable>
        )}

        {/* Staking CTA */}
        <SKRStakingCTA />

        {/* Quick links */}
        <View className="mt-4 gap-2">
          {[
            { label: '📊 Reward history', route: '/skr/rewards' as const },
            { label: '💰 $SKR balance details', route: '/skr/balance' as const },
          ].map((item) => (
            <Pressable
              key={item.route}
              className="bg-grove-card rounded-grove p-4 border border-grove-border flex-row items-center justify-between active:opacity-80"
              onPress={() => router.push(item.route)}
            >
              <Text className="text-grove-text">{item.label}</Text>
              <Text className="text-grove-textMuted">›</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
