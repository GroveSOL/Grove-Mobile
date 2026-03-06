/**
 * Discover tab — search, category filter, trending templates, social proof, charities.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  SafeAreaView,
  TextInput,
} from 'react-native';

import { useRouter } from 'expo-router';
import { CATEGORY_METADATA } from '../../src/constants/commitment';
import { APPROVED_CHARITIES } from '../../src/constants/charities';
import { CommitmentCategory } from '../../src/types/commitment.types';

/** Category color borders matching the spec */
const CATEGORY_COLORS: Record<CommitmentCategory, string> = {
  [CommitmentCategory.FITNESS]: '#22C55E',
  [CommitmentCategory.MINDFULNESS]: '#8B5CF6',
  [CommitmentCategory.LEARNING]: '#3B82F6',
  [CommitmentCategory.NUTRITION]: '#F59E0B',
  [CommitmentCategory.CRAFT]: '#EC4899',
  [CommitmentCategory.SOBRIETY]: '#14B8A6',
  [CommitmentCategory.FINANCE]: '#22D3EE',
  [CommitmentCategory.CUSTOM]: '#94A3B8',
};

interface TrendingTemplate {
  title: string;
  category: CommitmentCategory;
  durationDays: number;
  activeCount: number;
  completionPct: number;
}

const TRENDING_TEMPLATES: TrendingTemplate[] = [
  { title: 'Run 5K every day', category: CommitmentCategory.FITNESS, durationDays: 30, activeCount: 312, completionPct: 67 },
  { title: 'Meditate 10 min/day', category: CommitmentCategory.MINDFULNESS, durationDays: 21, activeCount: 248, completionPct: 74 },
  { title: 'Read 30 min/day', category: CommitmentCategory.LEARNING, durationDays: 14, activeCount: 189, completionPct: 71 },
  { title: 'No alcohol for 30 days', category: CommitmentCategory.SOBRIETY, durationDays: 30, activeCount: 156, completionPct: 58 },
  { title: 'Journal every morning', category: CommitmentCategory.MINDFULNESS, durationDays: 21, activeCount: 133, completionPct: 79 },
  { title: 'Save $10 daily', category: CommitmentCategory.FINANCE, durationDays: 30, activeCount: 94, completionPct: 63 },
];

const SOCIAL_PROOF = [
  { name: 'Alex', activity: 'Daily 5K running', day: 12, duration: 30 },
  { name: 'Maria', activity: 'Morning meditation', day: 7, duration: 21 },
  { name: 'James', activity: 'No sugar challenge', day: 19, duration: 30 },
];

/** Discover tab screen */
export default function DiscoverTab(): React.JSX.Element {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CommitmentCategory | null>(null);

  const categories = Object.values(CommitmentCategory);

  const filteredTemplates = TRENDING_TEMPLATES.filter((t) => {
    const matchesSearch =
      search.length === 0 ||
      t.title.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = !selectedCategory || t.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <SafeAreaView className="flex-1 bg-bg-bark">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
      >
        {/* Sticky search header */}
        <View className="bg-bg-bark px-6 pt-4 pb-3">
          <Text className="text-stone-text text-2xl font-bold mb-3">Discover</Text>
          <View className="flex-row items-center bg-bg-moss rounded-grove-sm px-4 py-3 border border-border-subtle">
            <Text className="text-stone-faint mr-2">🔍</Text>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search commitments…"
              placeholderTextColor="#4A5448"
              className="flex-1 text-stone-text text-sm"
              returnKeyType="search"
              accessibilityLabel="Search commitment templates"
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')}>
                <Text className="text-stone-muted text-sm ml-2">✕</Text>
              </Pressable>
            )}
          </View>
        </View>

        <View className="px-6 pb-32">
          {/* Category filter — horizontal scroll */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-6 -mx-6 px-6"
            contentContainerStyle={{ gap: 8 }}
          >
            <Pressable
              onPress={() => setSelectedCategory(null)}
              className={`rounded-full px-4 py-2 border ${selectedCategory === null
                  ? 'bg-grove-primary border-grove-primary'
                  : 'bg-bg-moss border-border-subtle'
                }`}
            >
              <Text
                className={`text-sm font-medium ${selectedCategory === null ? 'text-bg-soil' : 'text-stone-muted'
                  }`}
              >
                All
              </Text>
            </Pressable>
            {categories.map((cat) => {
              const meta = CATEGORY_METADATA[cat];
              const isActive = selectedCategory === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setSelectedCategory(isActive ? null : cat)}
                  className={`rounded-full px-4 py-2 border flex-row items-center gap-1.5 ${isActive ? 'bg-grove-primary border-grove-primary' : 'bg-bg-moss border-border-subtle'
                    }`}
                >
                  <Text className="text-sm">{meta.emoji}</Text>
                  <Text
                    className={`text-sm font-medium ${isActive ? 'text-bg-soil' : 'text-stone-muted'}`}
                  >
                    {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Trending This Week */}
          <Text className="text-stone-text font-semibold text-base mb-3">
            Trending This Week 🔥
          </Text>
          {filteredTemplates.length === 0 ? (
            <Text className="text-stone-muted text-sm mb-6">
              No templates match your search.
            </Text>
          ) : (
            filteredTemplates.map((template) => {
              const meta = CATEGORY_METADATA[template.category];
              const color = CATEGORY_COLORS[template.category];
              return (
                <Pressable
                  key={template.title}
                  className="bg-bg-moss rounded-grove p-4 mb-3 border border-border-subtle active:opacity-80"
                  style={{ borderLeftWidth: 3, borderLeftColor: color }}
                  onPress={() => router.push('/commitment/create')}
                  accessibilityRole="button"
                  accessibilityLabel={`Start commitment: ${template.title}`}
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1 mr-3">
                      <Text className="text-stone-text font-semibold text-sm">
                        {meta.emoji} {template.title}
                      </Text>
                      <Text className="text-stone-muted text-xs mt-0.5">
                        {template.durationDays} days · {template.activeCount} people active
                      </Text>
                    </View>
                    <View className="items-end">
                      <View className="bg-grove-primary/10 rounded-grove-sm px-2 py-0.5">
                        <Text className="text-grove-primary text-xs font-semibold">
                          {template.completionPct}% complete
                        </Text>
                      </View>
                    </View>
                  </View>
                </Pressable>
              );
            })
          )}

          {/* Friends' Active Commitments */}
          <Text className="text-stone-text font-semibold text-base mt-4 mb-3">
            Friends' Active Commitments 👥
          </Text>
          {SOCIAL_PROOF.map((item) => (
            <View
              key={`${item.name}-${item.activity}`}
              className="bg-bg-moss rounded-grove p-3 mb-2 border border-border-subtle flex-row items-center"
            >
              {/* Avatar placeholder */}
              <View className="w-9 h-9 rounded-full bg-grove-primary/20 items-center justify-center mr-3">
                <Text className="text-grove-primary font-bold text-sm">
                  {item.name[0]}
                </Text>
              </View>
              <Text className="text-stone-muted text-sm flex-1">
                <Text className="text-stone-text font-semibold">{item.name}</Text>
                {' is '}
                <Text className="text-grove-primary font-semibold">{item.day} days</Text>
                {` into "${item.activity}"`}
              </Text>
            </View>
          ))}

          {/* Approved Charities */}
          <View className="flex-row items-center justify-between mt-6 mb-3">
            <Text className="text-stone-text font-semibold text-base">
              Approved Charities 🌍
            </Text>
            <Pressable
              onPress={() => router.push('/charity')}
              accessibilityRole="link"
            >
              <Text className="text-grove-primary text-sm">See all →</Text>
            </Pressable>
          </View>
          <Text className="text-stone-muted text-xs mb-3">
            Stake slashes from missed check-ins fund these causes.
          </Text>
          {APPROVED_CHARITIES.slice(0, 3).map((charity) => (
            <View
              key={charity.address}
              className="bg-bg-moss rounded-grove p-4 mb-3 border border-border-subtle"
            >
              <Text className="text-stone-text font-semibold">{charity.name}</Text>
              <Text className="text-stone-muted text-xs mt-1" numberOfLines={2}>
                {charity.description}
              </Text>
              <View className="flex-row mt-2 gap-2">
                {charity.acceptsSol && (
                  <View className="bg-sol-sage/10 rounded-grove-sm px-2 py-0.5 border border-sol-sage/20">
                    <Text className="text-sol-sage text-xs">SOL</Text>
                  </View>
                )}
                {charity.acceptsUsdc && (
                  <View className="bg-usdc-blue/10 rounded-grove-sm px-2 py-0.5 border border-usdc-blue/20">
                    <Text className="text-usdc-blue text-xs">USDC</Text>
                  </View>
                )}
              </View>
            </View>
          ))}

          {/* Nominate charity */}
          <Pressable
            className="border border-border-grove rounded-grove py-3 items-center mb-4 active:opacity-80"
            onPress={() => router.push('/charity')}
            accessibilityRole="button"
          >
            <Text className="text-grove-primary text-sm font-medium">
              + Nominate a Charity
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

