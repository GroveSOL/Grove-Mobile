/**
 * $SKR staking info screen — educates and deep-links to official staking portal.
 *
 * GROVE does NOT run its own staking.
 * This screen explains Guardian staking and opens stake.solanamobile.com.
 *
 * On Seeker: tries solanamobile://stake-skr deep link first.
 */
import React from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Pressable,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useSKRBalance } from '../../src/hooks/skr/useSKRBalance';
import { SKR_STAKING_URL, SKR_TOKEN_SYMBOL } from '../../src/constants/skr';

const SKR_DEEP_LINK = 'solanamobile://stake-skr';

async function openStaking(): Promise<void> {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  try {
    const canDeepLink = await Linking.canOpenURL(SKR_DEEP_LINK);
    if (canDeepLink) {
      await Linking.openURL(SKR_DEEP_LINK);
      return;
    }
  } catch {
    // Not on Seeker
  }
  await Linking.openURL(SKR_STAKING_URL);
}

/** Deep link to official $SKR staking info and portal */
export default function SKRStakeScreen(): React.JSX.Element {
  const router = useRouter();
  const { balance, isLoading } = useSKRBalance();
  const skrDisplay = balance ? (Number(balance.rawBalance) / 1e9).toFixed(2) : '0.00';

  return (
    <SafeAreaView className="flex-1 bg-bg-bark">
      {/* Header */}
      <View className="flex-row items-center px-6 pt-4 pb-2 gap-3">
        <Pressable onPress={() => router.back()} accessibilityRole="button">
          <Text className="text-grove-primary text-xl">←</Text>
        </Pressable>
        <Text className="text-stone-text text-xl font-bold">Stake $SKR</Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Explainer card */}
        <View className="bg-bg-moss rounded-grove p-4 mt-4 mb-4 border border-border-subtle">
          <Text className="text-stone-text font-semibold mb-3 text-base">
            What is $SKR staking?
          </Text>

          <View className="gap-3">
            <View className="flex-row gap-3">
              <Text className="text-harvest-gold text-base">◆</Text>
              <Text className="text-stone-muted text-sm flex-1 leading-5">
                <Text className="text-stone-text font-semibold">$SKR</Text> is the native
                token of the Solana Mobile ecosystem. Stake it to support{' '}
                <Text className="text-stone-text font-semibold">Guardians</Text> — the
                node operators who verify Seeker devices and review dApps.
              </Text>
            </View>
            <View className="flex-row gap-3">
              <Text className="text-harvest-gold text-base">◆</Text>
              <Text className="text-stone-muted text-sm flex-1 leading-5">
                Earn staking rewards: starts at{' '}
                <Text className="text-harvest-bright font-semibold">~10% APY</Text>, paid
                every 48 hours as inflation events occur.
              </Text>
            </View>
            <View className="flex-row gap-3">
              <Text className="text-harvest-gold text-base">◆</Text>
              <Text className="text-stone-muted text-sm flex-1 leading-5">
                Unstake anytime with a{' '}
                <Text className="text-stone-text font-semibold">48-hour cooldown</Text>.
                No lock-up period.
              </Text>
            </View>
          </View>
        </View>

        {/* Your balance */}
        <View className="bg-harvest-gold/10 border border-harvest-gold/30 rounded-grove p-4 mb-4">
          <Text className="text-stone-muted text-xs mb-1">Available to stake</Text>
          {isLoading ? (
            <ActivityIndicator color="#D97706" size="small" />
          ) : (
            <Text className="text-harvest-gold font-bold text-2xl font-mono">
              {skrDisplay} {SKR_TOKEN_SYMBOL}
            </Text>
          )}
        </View>

        {/* Stake Now CTA */}
        <Pressable
          className="bg-harvest-gold rounded-grove py-4 items-center mb-4 active:scale-95 active:opacity-90"
          onPress={() => void openStaking()}
          accessibilityRole="link"
          accessibilityLabel="Open official SKR staking portal"
        >
          <Text className="text-bg-soil font-bold text-base">
            Stake Now at stake.solanamobile.com →
          </Text>
        </Pressable>

        {/* Network stats card */}
        <View className="bg-bg-moss rounded-grove p-4 mb-4 border border-border-subtle">
          <Text className="text-stone-text font-semibold mb-3">
            Solana Mobile Network
          </Text>
          <View className="flex-row gap-3">
            <View className="flex-1 items-center bg-bg-bark rounded-grove-sm p-3 border border-border-subtle">
              <Text className="text-harvest-gold font-bold text-xl">48h</Text>
              <Text className="text-stone-muted text-xs text-center mt-0.5">
                Inflation events
              </Text>
            </View>
            <View className="flex-1 items-center bg-bg-bark rounded-grove-sm p-3 border border-border-subtle">
              <Text className="text-harvest-gold font-bold text-xl">10%</Text>
              <Text className="text-stone-muted text-xs text-center mt-0.5">
                Starting APY
              </Text>
            </View>
            <View className="flex-1 items-center bg-bg-bark rounded-grove-sm p-3 border border-border-subtle">
              <Text className="text-harvest-gold font-bold text-xl">2%</Text>
              <Text className="text-stone-muted text-xs text-center mt-0.5">
                APY floor
              </Text>
            </View>
          </View>
        </View>

        {/* Disclaimer */}
        <Text className="text-stone-faint text-xs text-center leading-4">
          Staking happens on Solana Mobile's official platform, not within GROVE.{'\n'}
          GROVE earns $SKR through ecosystem grants and protocol revenue to fund
          commitment completion rewards.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

