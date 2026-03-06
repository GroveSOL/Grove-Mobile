/**
 * RewardRateDisplay — shows the $SKR reward rate per check-in for a commitment duration.
 */
import React from 'react';
import { View, Text } from 'react-native';
import { SKR_REWARD_PER_CHECKIN_BY_DURATION } from '../../constants/skr';
import type { CommitmentDurationDays } from '../../types/commitment.types';

interface RewardRateDisplayProps {
  durationDays: CommitmentDurationDays;
  totalCheckIns: number;
}

/**
 * Displays the per-check-in and total $SKR reward for a given commitment duration.
 */
export function RewardRateDisplay({ durationDays, totalCheckIns }: RewardRateDisplayProps): React.JSX.Element {
  const perCheckin = SKR_REWARD_PER_CHECKIN_BY_DURATION[durationDays] ?? 0n;
  const totalReward = perCheckin * BigInt(totalCheckIns);

  const perCheckinDisplay = (Number(perCheckin) / 1e9).toFixed(0);
  const totalDisplay = (Number(totalReward) / 1e9).toFixed(0);

  return (
    <View className="bg-grove-skr/10 rounded-grove p-3 border border-grove-skr/20">
      <View className="flex-row justify-between items-center">
        <View>
          <Text className="text-grove-textMuted text-xs">Per check-in</Text>
          <Text className="text-grove-skr font-bold text-lg">{perCheckinDisplay} SKR</Text>
        </View>
        <Text className="text-grove-textMuted text-lg">×</Text>
        <View className="items-center">
          <Text className="text-grove-textMuted text-xs">Check-ins</Text>
          <Text className="text-grove-text font-bold text-lg">{totalCheckIns}</Text>
        </View>
        <Text className="text-grove-textMuted text-lg">=</Text>
        <View className="items-end">
          <Text className="text-grove-textMuted text-xs">Total reward</Text>
          <Text className="text-grove-skr font-bold text-lg">{totalDisplay} SKR</Text>
        </View>
      </View>
      <Text className="text-grove-textMuted text-xs mt-2 text-center">
        Paid from GROVE reward pool on successful completion
      </Text>
    </View>
  );
}
