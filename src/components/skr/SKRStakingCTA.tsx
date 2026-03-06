/**
 * SKRStakingCTA — harvest-gold CTA to official Solana Mobile $SKR staking page.
 *
 * On Seeker device: attempts deep link solanamobile://stake-skr first, falls back to URL.
 * Design: harvest-gold (#D97706) card per GROVE design system.
 *
 * GROVE does NOT run staking. This links to stake.solanamobile.com.
 */
import React from 'react';
import { View, Text, Pressable, Linking } from 'react-native';
import * as Haptics from 'expo-haptics';
import { SKR_STAKING_URL, SKR_TOKEN_SYMBOL, SKR_TOKEN_NAME } from '../../constants/skr';

/** Seeker deep link for native SKR staking intent */
const SKR_DEEP_LINK = 'solanamobile://stake-skr';

/**
 * Displays a harvest-gold CTA directing users to the official $SKR staking portal.
 * On Seeker hardware: tries the native intent first, then falls back to https.
 * GROVE does NOT run its own staking — it links to stake.solanamobile.com.
 */
export function SKRStakingCTA(): React.JSX.Element {
  const handlePress = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Try Seeker native deep link first
    try {
      const canDeepLink = await Linking.canOpenURL(SKR_DEEP_LINK);
      if (canDeepLink) {
        await Linking.openURL(SKR_DEEP_LINK);
        return;
      }
    } catch {
      // Not on Seeker — fall through to browser
    }
    await Linking.openURL(SKR_STAKING_URL);
  };

  return (
    <View className="rounded-grove p-4 border border-harvest-gold/40 bg-harvest-gold/10">
      {/* Header */}
      <View className="flex-row items-center gap-3 mb-3">
        <Text className="text-2xl">🔮</Text>
        <View className="flex-1">
          <Text className="text-harvest-bright font-bold text-base">
            {SKR_TOKEN_NAME} ({SKR_TOKEN_SYMBOL})
          </Text>
          <Text className="text-stone-muted text-xs mt-0.5">
            Official Solana Mobile Token
          </Text>
        </View>
      </View>

      {/* Description */}
      <Text className="text-stone-muted text-sm mb-3 leading-5">
        Stake your earned $SKR to support Guardians — the node operators who verify
        Seeker devices and review dApps. Earn additional network rewards on top of
        your GROVE commitment rewards.
      </Text>

      {/* Stats row */}
      <View className="flex-row gap-2 mb-4">
        <View className="flex-1 bg-bg-bark rounded-grove-sm p-2 items-center border border-harvest-gold/20">
          <Text className="text-harvest-gold font-bold text-lg">~10%</Text>
          <Text className="text-stone-muted text-xs">Starting APY</Text>
        </View>
        <View className="flex-1 bg-bg-bark rounded-grove-sm p-2 items-center border border-harvest-gold/20">
          <Text className="text-harvest-gold font-bold text-lg">48h</Text>
          <Text className="text-stone-muted text-xs">Reward events</Text>
        </View>
        <View className="flex-1 bg-bg-bark rounded-grove-sm p-2 items-center border border-harvest-gold/20">
          <Text className="text-harvest-gold font-bold text-lg">0%</Text>
          <Text className="text-stone-muted text-xs">Commission</Text>
        </View>
      </View>

      {/* CTA button */}
      <Pressable
        className="bg-harvest-gold rounded-grove py-3 items-center active:opacity-80 active:scale-95"
        onPress={() => void handlePress()}
        accessibilityRole="link"
        accessibilityLabel="Open official SKR staking portal at stake.solanamobile.com"
      >
        <Text className="text-bg-soil font-bold text-sm">
          Stake at stake.solanamobile.com →
        </Text>
      </Pressable>

      {/* Disclaimer */}
      <Text className="text-stone-faint text-xs mt-2 text-center">
        Staking handled by Solana Mobile — not within GROVE
      </Text>
    </View>
  );
}
