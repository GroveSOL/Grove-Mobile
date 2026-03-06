/**
 * Pod detail screen — members, history, trust scores.
 */
import React from 'react';
import { View, Text, ScrollView, SafeAreaView, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { usePod } from '../../src/hooks/pod/usePod';

/** Pod detail: members, history, trust score */
export default function PodDetailScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { members, isLoading } = usePod(id ?? '');

  return (
    <SafeAreaView className="flex-1 bg-grove-bg">
      <View className="flex-row items-center px-6 pt-4 pb-2 gap-3">
        <Pressable onPress={() => router.back()} accessibilityRole="button">
          <Text className="text-grove-primary text-xl">←</Text>
        </Pressable>
        <Text className="text-grove-text text-xl font-bold">Pod</Text>
        <Pressable
          className="ml-auto"
          onPress={() => router.push({ pathname: '/pod/invite', params: { commitmentId: id } })}
        >
          <Text className="text-grove-primary text-sm">+ Invite</Text>
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-6 pb-32">
        {isLoading ? (
          <Text className="text-grove-textMuted text-center mt-8">Loading...</Text>
        ) : members.length === 0 ? (
          <View className="items-center mt-16">
            <Text className="text-4xl mb-3">👥</Text>
            <Text className="text-grove-text font-semibold">No pod members yet</Text>
            <Text className="text-grove-textSecondary text-sm mt-1 text-center px-8">
              Invite friends to join your accountability pod
            </Text>
          </View>
        ) : (
          members.map((member) => (
            <View
              key={member.id}
              className="bg-grove-card rounded-grove p-4 mb-3 border border-grove-border"
            >
              <View className="flex-row items-center">
                <Text className="text-2xl mr-3">👤</Text>
                <View className="flex-1">
                  <Text className="text-grove-text font-semibold">
                    {member.displayName ?? member.memberWallet.slice(0, 12) + '...'}
                  </Text>
                  <Text className="text-grove-textMuted text-xs">{member.role}</Text>
                </View>
                <View className="items-end">
                  <Text className="text-grove-text font-bold">{member.trustScore}</Text>
                  <Text className="text-grove-textMuted text-xs">Trust</Text>
                </View>
              </View>
              <View className="mt-2 flex-row gap-4">
                <Text className="text-grove-textMuted text-xs">
                  {member.totalVerifications} verifications
                </Text>
                <Text className="text-grove-textMuted text-xs">
                  {member.correctVerifications} correct
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
