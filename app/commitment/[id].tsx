/**
 * Commitment detail screen — timeline, pod, P&L view.
 */
import React from 'react';
import { View, Text, ScrollView, SafeAreaView, Pressable, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCommitment } from '../../src/hooks/commitment/useCommitment';
import { usePod } from '../../src/hooks/pod/usePod';
import { CATEGORY_METADATA } from '../../src/constants/commitment';
import { formatSol, formatUsdc } from '../../src/utils/tokens';
import { formatFullDate } from '../../src/utils/format';
import { CommitmentStatus } from '../../src/types/commitment.types';

/** Commitment detail: timeline, pod members, P&L */
export default function CommitmentDetailScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { commitment, isLoading, error } = useCommitment(id ?? '');
  const { members } = usePod(id ?? '');

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-grove-bg items-center justify-center">
        <ActivityIndicator size="large" color="#22C55E" />
      </SafeAreaView>
    );
  }

  if (error || !commitment) {
    return (
      <SafeAreaView className="flex-1 bg-grove-bg items-center justify-center px-6">
        <Text className="text-red-400 text-center">{error?.message ?? 'Commitment not found'}</Text>
      </SafeAreaView>
    );
  }

  const category = CATEGORY_METADATA[commitment.category];
  const completionPct =
    commitment.totalCheckInsRequired > 0
      ? Math.floor((commitment.completedCheckIns / commitment.totalCheckInsRequired) * 100)
      : 0;

  const stakeDisplay =
    commitment.stakeSol > 0n
      ? `${formatSol(commitment.stakeSol)} SOL`
      : `$${formatUsdc(commitment.stakeUsdc)} USDC`;

  return (
    <SafeAreaView className="flex-1 bg-grove-bg">
      {/* Header */}
      <View className="flex-row items-center px-6 pt-4 pb-2 gap-3">
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back">
          <Text className="text-grove-primary text-xl">←</Text>
        </Pressable>
        <Text className="text-grove-text text-xl font-bold flex-1" numberOfLines={1}>
          {commitment.title}
        </Text>
        <Text className="text-2xl">{category.emoji}</Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-6 pb-32"
        showsVerticalScrollIndicator={false}
      >
        {/* Status & progress */}
        <View className="bg-grove-card rounded-grove p-4 mb-4 border border-grove-border">
          <View className="flex-row justify-between mb-3">
            <Text className="text-grove-textSecondary text-sm">{commitment.status}</Text>
            <Text className="text-grove-text font-semibold">{completionPct}% complete</Text>
          </View>
          <View className="h-2 bg-grove-border rounded-full overflow-hidden">
            <View
              className="h-full bg-grove-primary rounded-full"
              style={{ width: `${completionPct}%` }}
            />
          </View>
          <View className="flex-row justify-between mt-3">
            <Text className="text-grove-textMuted text-xs">
              ✅ {commitment.completedCheckIns} completed
            </Text>
            <Text className="text-grove-textMuted text-xs">
              ❌ {commitment.missedCheckIns} missed
            </Text>
            <Text className="text-grove-textMuted text-xs">
              🔥 {commitment.currentStreak} streak
            </Text>
          </View>
        </View>

        {/* Stake info */}
        <View className="bg-grove-card rounded-grove p-4 mb-4 border border-grove-border">
          <Text className="text-grove-textMuted text-xs mb-2">Stake at Risk</Text>
          <Text className="text-grove-text text-2xl font-bold">{stakeDisplay}</Text>
          <Text className="text-grove-textMuted text-xs mt-1">
            {commitment.slashPercentPerMiss}% slash per missed check-in
          </Text>
        </View>

        {/* $SKR rewards */}
        <View className="bg-grove-skr/10 rounded-grove p-4 mb-4 border border-grove-skr/20">
          <Text className="text-grove-skr font-semibold mb-1">$SKR Reward</Text>
          <Text className="text-grove-text text-2xl font-bold">
            {(Number(commitment.pendingSkrReward) / 1e9).toFixed(0)} SKR
          </Text>
          <Text className="text-grove-textMuted text-xs mt-1">
            Claimable on full completion (zero misses)
          </Text>
        </View>

        {/* Dates */}
        <View className="bg-grove-card rounded-grove p-4 mb-4 border border-grove-border">
          <View className="flex-row justify-between">
            <View>
              <Text className="text-grove-textMuted text-xs">Start</Text>
              <Text className="text-grove-text text-sm">{formatFullDate(commitment.startDate)}</Text>
            </View>
            <View className="items-end">
              <Text className="text-grove-textMuted text-xs">End</Text>
              <Text className="text-grove-text text-sm">{formatFullDate(commitment.endDate)}</Text>
            </View>
          </View>
        </View>

        {/* Check-in CTA */}
        {commitment.status === CommitmentStatus.ACTIVE && (
          <Pressable
            className="bg-grove-primary rounded-grove py-4 items-center mb-4 active:opacity-80"
            onPress={() => router.push(`/commitment/checkin/${commitment.id}`)}
            accessibilityRole="button"
          >
            <Text className="text-white font-bold text-lg">📷 Submit Today's Check-in</Text>
          </Pressable>
        )}

        {/* Pod members */}
        {members.length > 0 && (
          <View className="bg-grove-card rounded-grove p-4 border border-grove-border">
            <Text className="text-grove-text font-semibold mb-3">Your Pod</Text>
            {members.map((member) => (
              <View key={member.id} className="flex-row items-center mb-2">
                <Text className="text-lg mr-2">👤</Text>
                <View>
                  <Text className="text-grove-text text-sm">
                    {member.displayName ?? member.memberWallet.slice(0, 8) + '...'}
                  </Text>
                  <Text className="text-grove-textMuted text-xs">
                    Trust: {member.trustScore}/100
                  </Text>
                </View>
                <Text className="ml-auto text-grove-textMuted text-xs">{member.role}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
