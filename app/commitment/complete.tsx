/**
 * Completion celebration screen + $SKR claim.
 */
import React from 'react';
import { View, Text, Pressable, SafeAreaView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useCommitment } from '../../src/hooks/commitment/useCommitment';



/** Commitment completion celebration + SKR claim */
export default function CompleteScreen(): React.JSX.Element {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { commitment } = useCommitment(id ?? '');


  return (
    <SafeAreaView className="flex-1 bg-grove-bg items-center justify-center px-6">
      <Text className="text-8xl mb-6">🏆</Text>
      <Text className="text-grove-text text-3xl font-bold text-center mb-2">
        Commitment Complete!
      </Text>
      {commitment && (
        <>
          <Text className="text-grove-textSecondary text-lg text-center mb-6">
            {commitment.title}
          </Text>
          <View className="bg-grove-skr/10 rounded-grove p-6 border border-grove-skr/20 w-full mb-8 items-center">
            <Text className="text-grove-textMuted text-sm mb-2">$SKR Reward Earned</Text>
            <Text className="text-grove-skr text-5xl font-bold">
              {(Number(commitment.pendingSkrReward) / 1e9).toFixed(0)}
            </Text>
            <Text className="text-grove-skrLight text-xl font-semibold">SKR</Text>
          </View>
          <Pressable
            className="bg-grove-primary rounded-grove py-4 w-full items-center mb-4 active:opacity-80"
            onPress={() => router.replace('/grove')}
          >
            <Text className="text-white font-bold text-lg">Back to Grove 🌿</Text>
          </Pressable>
        </>
      )}
    </SafeAreaView>
  );
}
