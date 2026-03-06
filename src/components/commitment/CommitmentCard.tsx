// CommitmentCard — displays a summary of a single commitment.
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import type { Commitment } from '../../types/commitment.types';
import { CommitmentStatus } from '../../types/commitment.types';
import { formatSol, formatUsdc } from '../../utils/tokens';
import { formatRelativeTime } from '../../utils/time';

import { CATEGORY_METADATA } from '../../constants/commitment';


interface CommitmentCardProps {
  commitment: Commitment;
  onPress: (id: string) => void;
}

const STATUS_COLORS: Record<CommitmentStatus, string> = {
  [CommitmentStatus.PENDING_POD]: 'text-yellow-400',
  [CommitmentStatus.ACTIVE]: 'text-green-400',
  [CommitmentStatus.COMPLETED]: 'text-purple-400',
  [CommitmentStatus.FAILED]: 'text-red-400',
  [CommitmentStatus.VOIDED]: 'text-gray-400',
  [CommitmentStatus.SLASHED]: 'text-red-600',
};

/** Displays a commitment summary card with stake, streak, and status. */
export function CommitmentCard({ commitment, onPress }: CommitmentCardProps): React.JSX.Element {
  const categoryMeta = CATEGORY_METADATA[commitment.category];
  const completionPct =
    commitment.totalCheckInsRequired > 0
      ? Math.floor(
        (commitment.completedCheckIns / commitment.totalCheckInsRequired) * 100,
      )
      : 0;

  const stakeDisplay =
    commitment.stakeSol > 0n
      ? `${formatSol(commitment.stakeSol)} SOL`
      : `$${formatUsdc(commitment.stakeUsdc)} USDC`;

  return (
    <Pressable
      className="bg-grove-card rounded-grove p-4 mb-3 border border-grove-border active:opacity-80"
      onPress={() => onPress(commitment.id)}
      accessibilityRole="button"
      accessibilityLabel={`${commitment.title} commitment`}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center gap-2">
          <Text className="text-xl">{categoryMeta.emoji}</Text>
          <Text className="text-grove-text font-semibold text-base flex-1" numberOfLines={1}>
            {commitment.title}
          </Text>
        </View>
        <Text className={`text-xs font-medium ${STATUS_COLORS[commitment.status]}`}>
          {commitment.status.replace('_', ' ')}
        </Text>
      </View>

      {/* Progress bar */}
      <View className="h-1.5 bg-grove-border rounded-full mb-3 overflow-hidden">
        <View
          className="h-full bg-grove-primary rounded-full"
          style={{ width: `${completionPct}%` }}
        />
      </View>

      {/* Stats row */}
      <View className="flex-row justify-between">
        <View className="items-center">
          <Text className="text-grove-textMuted text-xs">Stake</Text>
          <Text className="text-grove-text text-sm font-medium">{stakeDisplay}</Text>
        </View>
        <View className="items-center">
          <Text className="text-grove-textMuted text-xs">Streak</Text>
          <Text className="text-grove-text text-sm font-medium">
            {commitment.currentStreak} 🔥
          </Text>
        </View>
        <View className="items-center">
          <Text className="text-grove-textMuted text-xs">Progress</Text>
          <Text className="text-grove-text text-sm font-medium">
            {commitment.completedCheckIns}/{commitment.totalCheckInsRequired}
          </Text>
        </View>
        <View className="items-center">
          <Text className="text-grove-textMuted text-xs">$SKR</Text>
          <Text className="text-grove-skr text-sm font-medium">
            {(Number(commitment.pendingSkrReward) / 1e9).toFixed(0)}
          </Text>
        </View>
      </View>

      {/* Created at */}
      <Text className="text-grove-textMuted text-xs mt-2">
        {formatRelativeTime(commitment.createdAt)}
      </Text>
    </Pressable>

  );
}
