/**
 * Onboarding screen — wallet connect + profile setup + $SKR introduction.
 */
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useWallet } from '../../src/hooks/useWallet';
import { useWalletStore } from '../../src/stores/wallet.store';
import { SKR_TOKEN_SYMBOL } from '../../src/constants/skr';

/** Onboarding screen with wallet connection and app introduction */
export default function OnboardScreen(): React.JSX.Element {
  const router = useRouter();
  const { connect, isConnecting, connectionError } = useWallet();

  const handleConnect = async () => {
    await connect();
    if (useWalletStore.getState().walletAddress) {
      router.replace('/grove');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-grove-bg">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-6 py-8"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <View className="items-center mb-10">
          <Text className="text-6xl mb-4">🌿</Text>
          <Text className="text-grove-text text-4xl font-bold tracking-tight">Grove</Text>
          <Text className="text-grove-textSecondary text-base text-center mt-2">
            On-chain habit commitment staking
          </Text>
        </View>

        {/* Value props */}
        <View className="gap-4 mb-10">
          {[
            { emoji: '💰', title: 'Stake real SOL or USDC', desc: 'Put skin in the game. Real money means real commitment.' },
            { emoji: '👥', title: 'Accountability pod', desc: '3–5 friends verify your daily proof. Miss a day, lose your stake.' },
            { emoji: '🏆', title: `Earn ${SKR_TOKEN_SYMBOL} rewards`, desc: 'Complete your commitment, get your stake back PLUS $SKR.' },
            { emoji: '⚡', title: 'Built for Seeker', desc: 'Invisible signing via Seed Vault. Native Solana Mobile experience.' },
          ].map((item) => (
            <View key={item.title} className="flex-row items-start gap-4">
              <Text className="text-2xl">{item.emoji}</Text>
              <View className="flex-1">
                <Text className="text-grove-text font-semibold">{item.title}</Text>
                <Text className="text-grove-textSecondary text-sm mt-0.5">{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* $SKR info */}
        <View className="bg-grove-skr/10 rounded-grove p-4 border border-grove-skr/20 mb-8">
          <Text className="text-grove-skr font-semibold mb-1">About ${SKR_TOKEN_SYMBOL}</Text>
          <Text className="text-grove-textSecondary text-sm">
            $SKR is the official Seeker ecosystem token by Solana Mobile. Grove integrates
            $SKR as the reward layer — every completed commitment earns you real $SKR from
            Grove's reward pool.
          </Text>
        </View>

        {/* CTA */}
        {connectionError ? (
          <Text className="text-red-400 text-sm text-center mb-4">{connectionError}</Text>
        ) : null}

        <Pressable
          className="bg-grove-primary rounded-grove py-4 items-center active:opacity-80 mb-4"
          onPress={() => void handleConnect()}
          disabled={isConnecting}
          accessibilityRole="button"
          accessibilityLabel="Connect wallet to get started"
        >
          {isConnecting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-bold text-lg">Connect Wallet</Text>
          )}
        </Pressable>

        <Text className="text-grove-textMuted text-xs text-center">
          Uses Solana Mobile Wallet Adapter with Solana Kit transaction relay
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
