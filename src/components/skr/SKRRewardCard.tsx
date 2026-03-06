/**
 * SKRRewardCard — displays a claimable $SKR reward from a completed commitment.
 */
import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import type { SKRRewardEntry } from '../../types/skr.types';
import { useClaimSKRReward } from '../../hooks/commitment/useClaimSKRReward';
import { formatRelativeTime } from '../../utils/time';

interface SKRRewardCardProps {
  reward: SKRRewardEntry;
}

/**
 * Displays a claimable $SKR reward entry with a claim button.
 * Rewards are transferred from the GROVE reward pool to the user's wallet.
 */
export function SKRRewardCard({ reward }: SKRRewardCardProps): React.JSX.Element {
  const { mutate: claim, isPending } = useClaimSKRReward();

  const skrAmount = (Number(reward.amountSKR) / 1e9).toFixed(2);

  const handleClaim = () => {
    claim({
      commitmentId: reward.commitmentId,
      rewardEntryId: reward.id,
    });
  };

  return (
    <View className="bg-grove-card rounded-grove p-4 border border-grove-skr/20 mb-3">
      <View className="flex-row justify-between items-start mb-2">
        <View className="flex-1 mr-3">
          <Text className="text-grove-text font-semibold text-sm" numberOfLines={1}>
            {reward.commitmentTitle}
          </Text>
          <Text className="text-grove-textMuted text-xs mt-0.5">
            {reward.source === 'commitment_completion'
              ? '🏆 Commitment completed'
              : '✅ Verification bonus'}
          </Text>
        </View>
        <View className="items-end">
          <Text className="text-grove-skr font-bold text-xl">+{skrAmount}</Text>
          <Text className="text-grove-skrLight text-xs">SKR</Text>
        </View>
      </View>

      <View className="flex-row justify-between items-center">
        <Text className="text-grove-textMuted text-xs">
          {formatRelativeTime(reward.earnedAt)}
        </Text>
        {!reward.claimed ? (
          <Pressable
            className="bg-grove-skr/20 rounded-grove-sm px-4 py-1.5 active:opacity-70"
            onPress={handleClaim}
            disabled={isPending}
            accessibilityRole="button"
            accessibilityLabel={`Claim ${skrAmount} SKR`}
          >
            {isPending ? (
              <ActivityIndicator size="small" color="#A78BFA" />
            ) : (
              <Text className="text-grove-skr font-semibold text-sm">Claim</Text>
            )}
          </Pressable>
        ) : (
          <Text className="text-grove-textMuted text-xs">✓ Claimed</Text>
        )}
      </View>
    </View>
  );
}
