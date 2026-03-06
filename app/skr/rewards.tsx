/**
 * $SKR rewards screen — history, projections, and reward rate table.
 *
 * Layout:
 * - Total earned all-time
 * - Active commitment projections ("Up to X.X $SKR if you complete [title]")
 * - Reward rate table per duration
 * - Full reward history FlatList
 */
import React from 'react';
import {
  View,
  Text,
  FlatList,
  SafeAreaView,
  Pressable,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSKRRewardHistory } from '../../src/hooks/skr/useSKRRewardHistory';
import { useMyCommitments } from '../../src/hooks/commitment/useMyCommitments';
import { CommitmentStatus } from '../../src/types/commitment.types';
import type { SKRRewardEntry } from '../../src/types/skr.types';

/** Display table per spec — per-check-in rates with max reward */
const REWARD_TABLE: Array<{
  days: number;
  checkIns: number;
  perCheckin: string;
  maxReward: string;
}> = [
  { days: 7,  checkIns: 7,  perCheckin: '0.5 $SKR',  maxReward: '3.5 $SKR'  },
  { days: 14, checkIns: 14, perCheckin: '0.6 $SKR',  maxReward: '8.4 $SKR'  },
  { days: 21, checkIns: 21, perCheckin: '0.7 $SKR',  maxReward: '14.7 $SKR' },
  { days: 30, checkIns: 30, perCheckin: '0.9 $SKR',  maxReward: '27.0 $SKR' },
  { days: 60, checkIns: 60, perCheckin: '1.2 $SKR',  maxReward: '72.0 $SKR' },
  { days: 90, checkIns: 90, perCheckin: '1.5 $SKR',  maxReward: '135.0 $SKR'},
];

function RewardRow({ item }: { item: SKRRewardEntry }): React.JSX.Element {
  const skrAmount = (Number(item.amountSKR) / 1e9).toFixed(2);
  const isCompletion = item.source === 'commitment_completion';
  const date = new Date(item.earnedAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return (
    <View className="flex-row items-center py-3 border-b border-border-subtle">
      <View
        className={`rounded-grove-sm px-2 py-1 mr-3 ${isCompletion ? 'bg-grove-primary/10' : 'bg-harvest-gold/10'}`}
      >
        <Text
          className={`text-xs font-semibold ${isCompletion ? 'text-grove-primary' : 'text-harvest-gold'}`}
        >
          {isCompletion ? '🏆' : '🤝'}
        </Text>
      </View>
      <View className="flex-1">
        <Text className="text-stone-text text-sm" numberOfLines={1}>
          {item.commitmentTitle}
        </Text>
        <Text className="text-stone-muted text-xs">{date}</Text>
      </View>
      <View className="items-end">
        <Text className="text-harvest-gold font-bold font-mono text-sm">
          +{skrAmount} SKR
        </Text>
        {item.claimed ? (
          <Text className="text-grove-primary text-xs">Claimed</Text>
        ) : (
          <Text className="text-harvest-bright text-xs">Pending</Text>
        )}
      </View>
    </View>
  );
}

/** $SKR rewards history + projections + rate table */
export default function SKRRewardsScreen(): React.JSX.Element {
  const router = useRouter();
  const { history, totalEarned, isLoading, error } = useSKRRewardHistory();
  const { commitments } = useMyCommitments();

  const activeCommitments = commitments.filter(
    (c) => c.status === CommitmentStatus.ACTIVE,
  );

  const refetch = () => {
    // trigger via query invalidation — handled by useSKRRewardHistory internally
  };

  const renderHeader = () => (
    <>
      {/* Total earned card */}
      <View className="bg-harvest-gold/10 border border-harvest-gold/40 rounded-grove p-4 mb-4">
        <Text className="text-stone-muted text-xs mb-1">Total earned from GROVE (all-time)</Text>
        <Text className="text-harvest-gold font-bold text-3xl font-mono">
          {(Number(totalEarned) / 1e9).toFixed(2)} SKR
        </Text>
      </View>

      {/* Active commitment projections */}
      {activeCommitments.length > 0 && (
        <View className="bg-bg-moss rounded-grove p-4 mb-4 border border-border-subtle">
          <Text className="text-stone-text font-semibold mb-2">
            Projected Rewards
          </Text>
          {activeCommitments.map((c) => {
            const remaining = c.totalCheckInsRequired - c.completedCheckIns;
            const projectedRaw = c.skrRewardPerCheckin * BigInt(remaining);
            const projected = (Number(projectedRaw) / 1e9).toFixed(1);
            return (
              <View key={c.id} className="flex-row justify-between py-2 border-b border-border-subtle last:border-0">
                <Text className="text-stone-muted text-sm flex-1 mr-2" numberOfLines={1}>
                  {c.title}
                </Text>
                <Text className="text-harvest-gold font-semibold font-mono text-sm">
                  Up to {projected} $SKR
                </Text>
              </View>
            );
          })}
          <Text className="text-stone-faint text-xs mt-2">
            Paid on full completion with zero missed check-ins.
          </Text>
        </View>
      )}

      {/* Reward rate table */}
      <View className="bg-bg-moss rounded-grove overflow-hidden mb-4 border border-border-subtle">
        <View className="px-4 py-3 border-b border-border-subtle">
          <Text className="text-stone-text font-semibold">Reward Rates</Text>
          <Text className="text-stone-muted text-xs mt-0.5">
            Sourced from GROVE's ecosystem grant pool — no new $SKR minted.
          </Text>
        </View>

        {/* Table header */}
        <View className="flex-row px-4 py-2 bg-bg-bark">
          <Text className="text-stone-faint text-xs font-semibold w-14">Days</Text>
          <Text className="text-stone-faint text-xs font-semibold w-14">Check-ins</Text>
          <Text className="text-stone-faint text-xs font-semibold flex-1">Per check-in</Text>
          <Text className="text-stone-faint text-xs font-semibold">Max reward</Text>
        </View>

        {REWARD_TABLE.map((row, idx) => (
          <View
            key={row.days}
            className={`flex-row px-4 py-3 items-center ${
              idx < REWARD_TABLE.length - 1 ? 'border-b border-border-subtle' : ''
            }`}
          >
            <Text className="text-stone-text text-sm font-mono w-14">{row.days}</Text>
            <Text className="text-stone-muted text-sm font-mono w-14">{row.checkIns}</Text>
            <Text className="text-harvest-gold text-sm font-mono flex-1">{row.perCheckin}</Text>
            <Text className="text-harvest-bright text-sm font-bold font-mono">{row.maxReward}</Text>
          </View>
        ))}
      </View>

      {/* History heading */}
      <Text className="text-stone-text font-semibold text-base mb-2">
        Reward History
      </Text>
    </>
  );

  const renderEmpty = () => {
    if (isLoading) return null;
    return (
      <View className="py-12 items-center">
        <Text className="text-4xl mb-3">🎋</Text>
        <Text className="text-stone-text font-semibold">No rewards yet</Text>
        <Text className="text-stone-muted text-sm text-center mt-1 px-8">
          Complete a commitment without any missed check-ins to earn $SKR.
        </Text>
      </View>
    );
  };

  if (error) {
    return (
      <SafeAreaView className="flex-1 bg-bg-bark items-center justify-center px-8">
        <Text className="text-ember-red text-center">{error.message}</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-bg-bark">
      {/* Header */}
      <View className="flex-row items-center px-6 pt-4 pb-2 gap-3">
        <Pressable onPress={() => router.back()} accessibilityRole="button">
          <Text className="text-grove-primary text-xl">←</Text>
        </Pressable>
        <Text className="text-stone-text text-xl font-bold">$SKR Rewards</Text>
      </View>

      <FlatList
        data={history}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <RewardRow item={item} />}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refetch}
            tintColor="#D97706"
          />
        }
      />
    </SafeAreaView>
  );
}

