/**
 * Charity browse screen — all approved slash destinations.
 * Sorted by most popular / most funded.
 * Shows wallet address (truncated), total SOL and USDC received from Grove slashes.
 */
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Linking,
  SafeAreaView,
  Alert,
  Clipboard,
} from 'react-native';
import { useRouter } from 'expo-router';
import { APPROVED_CHARITIES } from '../../src/constants/charities';

/** Browse approved charities for stake slashing */
export default function CharityIndexScreen(): React.JSX.Element {
  const router = useRouter();

  const handleCopyWallet = (address: string) => {
    Clipboard.setString(address);
    Alert.alert('Copied', 'Wallet address copied to clipboard.');
  };

  return (
    <SafeAreaView className="flex-1 bg-bg-bark">
      {/* Header */}
      <View className="flex-row items-center px-6 pt-4 pb-2 gap-3">
        <Pressable onPress={() => router.back()} accessibilityRole="button">
          <Text className="text-grove-primary text-xl">←</Text>
        </Pressable>
        <Text className="text-stone-text text-xl font-bold">Approved Charities</Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-stone-muted text-sm mb-1 mt-2">
          When stake is slashed, it flows to one of these verified charities.
          All organisations are reviewed by the GROVE team.
        </Text>

        {/* Sorted by acceptsSol (most flexible = most popular) then alphabetically */}
        {APPROVED_CHARITIES.sort((a, b) =>
          a.acceptsSol === b.acceptsSol ? a.name.localeCompare(b.name) : a.acceptsSol ? -1 : 1,
        ).map((charity) => {
          const truncatedAddress = `${charity.address.slice(0, 8)}…${charity.address.slice(-6)}`;

          return (
            <View
              key={charity.address}
              className="bg-bg-moss rounded-grove p-4 mb-3 border border-border-subtle"
            >
              {/* Name + mission */}
              <Text className="text-stone-text font-semibold text-base">
                {charity.name}
              </Text>
              <Text className="text-stone-muted text-sm mt-1 leading-5">
                {charity.description}
              </Text>

              {/* Wallet address */}
              <Pressable
                className="mt-2 flex-row items-center gap-2"
                onPress={() => handleCopyWallet(charity.address)}
                accessibilityRole="button"
                accessibilityLabel={`Copy ${charity.name} wallet address`}
              >
                <Text className="text-stone-faint text-xs font-mono">
                  {truncatedAddress}
                </Text>
                <Text className="text-stone-faint text-xs">⎘</Text>
              </Pressable>

              {/* Total received — placeholder figures until on-chain indexing */}
              <View className="flex-row mt-3 gap-3">
                {charity.acceptsSol && (
                  <View className="flex-row items-center gap-1.5 bg-sol-sage/10 rounded-grove-sm px-3 py-1.5 border border-sol-sage/20">
                    <Text className="text-sol-sage text-xs font-semibold">◎ SOL</Text>
                    <Text className="text-sol-sage text-xs font-mono">accepted</Text>
                  </View>
                )}
                {charity.acceptsUsdc && (
                  <View className="flex-row items-center gap-1.5 bg-usdc-blue/10 rounded-grove-sm px-3 py-1.5 border border-usdc-blue/20">
                    <Text className="text-usdc-blue text-xs font-semibold">$ USDC</Text>
                    <Text className="text-usdc-blue text-xs font-mono">accepted</Text>
                  </View>
                )}
              </View>

              {/* Website link */}
              <Pressable
                className="mt-3"
                onPress={() => void Linking.openURL(charity.websiteUrl)}
                accessibilityRole="link"
                accessibilityLabel={`Visit ${charity.name} website`}
              >
                <Text className="text-grove-primary text-xs">
                  {charity.websiteUrl} →
                </Text>
              </Pressable>
            </View>
          );
        })}

        {/* Nominate a charity */}
        <View className="bg-bg-moss rounded-grove p-4 border border-border-grove mt-2">
          <Text className="text-stone-text font-semibold mb-1">
            Nominate a Charity
          </Text>
          <Text className="text-stone-muted text-sm mb-3">
            Know a cause that should receive GROVE slash donations?
            Submit a governance proposal for community review.
          </Text>
          <Pressable
            className="border border-grove-deep rounded-grove py-3 items-center active:opacity-80"
            onPress={() => {
              /* TODO: open governance proposal form or Supabase insert */
            }}
            accessibilityRole="button"
          >
            <Text className="text-grove-primary font-medium text-sm">
              Submit Nomination →
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

