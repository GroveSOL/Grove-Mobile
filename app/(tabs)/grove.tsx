/**
 * My Grove tab — active commitments dashboard.
 */
import React from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useMyCommitments } from '../../src/hooks/commitment/useMyCommitments';
import { CommitmentCard } from '../../src/components/commitment/CommitmentCard';
import type { Commitment } from '../../src/types/commitment.types';

/** MY GROVE: active commitments dashboard */
export default function GroveTab(): React.JSX.Element {
  const router = useRouter();
  const { commitments, isLoading, refetch } = useMyCommitments();

  const handleCommitmentPress = (id: string) => {
    router.push(`/commitment/${id}`);
  };

  const handleCreatePress = () => {
    router.push('/commitment/create');
  };

  const renderItem = ({ item }: { item: Commitment }) => (
    <CommitmentCard commitment={item} onPress={handleCommitmentPress} />
  );

  const renderEmpty = () => (
    <View className="flex-1 items-center justify-center py-20">
      <Text className="text-5xl mb-4">🌱</Text>
      <Text className="text-grove-text font-semibold text-xl mb-2">Plant your first seed</Text>
      <Text className="text-grove-textSecondary text-center px-8">
        Create a commitment, stake SOL or USDC, and let your pod hold you accountable.
      </Text>
      <Pressable
        className="bg-grove-primary rounded-grove px-6 py-3 mt-6 active:opacity-80"
        onPress={handleCreatePress}
        accessibilityRole="button"
      >
        <Text className="text-white font-semibold">Create Commitment</Text>
      </Pressable>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-grove-bg">
      {/* Header */}
      <View className="flex-row items-center justify-between px-6 pt-4 pb-3">
        <View>
          <Text className="text-grove-text text-2xl font-bold">My Grove</Text>
          <Text className="text-grove-textSecondary text-sm">
            {commitments.length} active commitment{commitments.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <Pressable
          className="bg-grove-primary rounded-full w-10 h-10 items-center justify-center active:opacity-80"
          onPress={handleCreatePress}
          accessibilityRole="button"
          accessibilityLabel="Create new commitment"
        >
          <Text className="text-white text-xl font-bold">+</Text>
        </Pressable>
      </View>

      <FlatList
        data={commitments}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32 }}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refetch}
            tintColor="#22C55E"
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}
