/**
 * Pod invite screen — invite friends to a commitment pod.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { usePodInvite } from '../../src/hooks/pod/usePodInvite';

/** Invite friends to a commitment pod */
export default function PodInviteScreen(): React.JSX.Element {
  const router = useRouter();
  const { commitmentId } = useLocalSearchParams<{ commitmentId: string }>();
  const [walletAddress, setWalletAddress] = useState('');
  const { mutate: invite, isPending, error, isSuccess } = usePodInvite();

  const handleInvite = () => {
    if (!commitmentId || !walletAddress.trim()) return;
    invite({ commitmentId, invitedWallet: walletAddress.trim() });
  };

  return (
    <SafeAreaView className="flex-1 bg-grove-bg">
      <View className="flex-row items-center px-6 pt-4 pb-2 gap-3">
        <Pressable onPress={() => router.back()} accessibilityRole="button">
          <Text className="text-grove-primary text-xl">←</Text>
        </Pressable>
        <Text className="text-grove-text text-xl font-bold">Invite Pod Member</Text>
      </View>

      <View className="px-6 mt-4 gap-4">
        <Text className="text-grove-textSecondary text-sm">
          Enter the Solana wallet address of the person you want to invite to your accountability pod.
        </Text>

        <TextInput
          className="bg-grove-card text-grove-text rounded-grove p-4 border border-grove-border font-mono text-sm"
          placeholder="Wallet address (base58)"
          placeholderTextColor="#4B5563"
          value={walletAddress}
          onChangeText={setWalletAddress}
          autoCapitalize="none"
          autoCorrect={false}
        />

        {error ? (
          <Text className="text-red-400 text-sm">{(error as Error).message}</Text>
        ) : null}

        {isSuccess && (
          <Text className="text-grove-primary text-sm">✅ Invite sent!</Text>
        )}

        <Pressable
          className="bg-grove-primary rounded-grove py-4 items-center active:opacity-80"
          onPress={handleInvite}
          disabled={isPending || !walletAddress.trim()}
        >
          {isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-bold">Send Invite</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
