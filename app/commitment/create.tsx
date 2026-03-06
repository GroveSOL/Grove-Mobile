/**
 * New commitment creation wizard — 5 steps.
 *
 * Step 1: THE GOAL      — category icon grid, title, description/proof requirements
 * Step 2: SCHEDULE      — frequency, duration, daily deadline time
 * Step 3: THE STAKE     — SOL/USDC amounts, slash %, slash destination
 * Step 4: YOUR POD      — pod size, invite members
 * Step 5: REVIEW        — read-only summary + "I understand" checkbox + Create
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';

import { useRouter } from 'expo-router';
import { useCreateCommitment } from '../../src/hooks/commitment/useCreateCommitment';
import {
  CATEGORY_METADATA,
  VALID_DURATION_DAYS,
  VALID_SLASH_PERCENTS,
  VALID_POD_SIZES,
  FREQUENCY_METADATA,
  COMMITMENT_TITLE_MAX_LENGTH,
  COMMITMENT_DESCRIPTION_MAX_LENGTH,
} from '../../src/constants/commitment';
import { APPROVED_CHARITIES } from '../../src/constants/charities';
import {
  CommitmentCategory,
  CommitmentFrequency,
  SlashDestination,
} from '../../src/types/commitment.types';
import { SKR_REWARD_PER_CHECKIN_BY_DURATION } from '../../src/constants/skr';
import { formatSKR, formatSol, formatUsdc, solToLamports, usdcToUnits } from '../../src/utils/tokens';
import { RewardRateDisplay } from '../../src/components/skr/RewardRateDisplay';
import type { CreateCommitmentInput } from '../../src/hooks/commitment/useCreateCommitment';

const TOTAL_STEPS = 5;

const CATEGORY_PROOF_PLACEHOLDERS: Record<CommitmentCategory, string> = {
  [CommitmentCategory.FITNESS]: 'e.g. Photo of workout gear + GPS screenshot showing ≥5 km run',
  [CommitmentCategory.MINDFULNESS]: "e.g. Screenshot of meditation app showing today's session",
  [CommitmentCategory.LEARNING]: "e.g. Photo of open book showing today's date + chapter reached",
  [CommitmentCategory.NUTRITION]: 'e.g. Photo of meal showing no processed food',
  [CommitmentCategory.CRAFT]: "e.g. Photo/video of today's creative work",
  [CommitmentCategory.SOBRIETY]: 'e.g. Selfie with timestamp + "Day X sober" written on paper',
  [CommitmentCategory.FINANCE]: 'e.g. Screenshot of savings account balance',
  [CommitmentCategory.CUSTOM]: 'Describe exactly what photo/video evidence proves completion',
};

/** New commitment creation wizard */
export default function CreateCommitmentScreen(): React.JSX.Element {
  const router = useRouter();
  const { mutate: createCommitment, isPending, error } = useCreateCommitment();

  const [step, setStep] = useState(1);
  const [understood, setUnderstood] = useState(false);

  const [form, setForm] = useState<Partial<CreateCommitmentInput>>({
    category: CommitmentCategory.FITNESS,
    frequency: CommitmentFrequency.DAILY,
    durationDays: 30,
    slashDestination: SlashDestination.POD_SPLIT,
    slashPercentPerMiss: 10,
    podSize: 3,
    checkInDeadlineHour: 23,
    stakeSol: 0n,
    stakeUsdc: 0n,
    totalStakeUsdEquivalent: 0,
    charityAddress: null,
    startDate: new Date().toISOString(),
  });

  const [solInput, setSolInput] = useState('');
  const [usdcInput, setUsdcInput] = useState('');

  const update = (updates: Partial<CreateCommitmentInput>) =>
    setForm((prev) => ({ ...prev, ...updates }));

  const totalCheckIns =
    form.frequency && form.durationDays
      ? FREQUENCY_METADATA[form.frequency].checksPerDuration(form.durationDays)
      : 0;

  const skrPerCheckin = form.durationDays
    ? SKR_REWARD_PER_CHECKIN_BY_DURATION[form.durationDays] ?? 0n
    : 0n;

  const totalSkrReward = skrPerCheckin * BigInt(totalCheckIns);

  const slashMissCount = (n: number) => {
    const stakeSol = form.stakeSol ?? 0n;
    const stakeUsdc = form.stakeUsdc ?? 0n;
    const pct = form.slashPercentPerMiss ?? 10;
    const remainingPct = Math.pow(1 - pct / 100, n);
    return {
      sol: BigInt(Math.floor(Number(stakeSol) * remainingPct)),
      usdc: BigInt(Math.floor(Number(stakeUsdc) * remainingPct)),
    };
  };

  const canProceed = (): boolean => {
    switch (step) {
      case 1:
        return !!(form.title?.trim() && form.description?.trim() && form.proofRequirements?.trim());
      case 2:
        return !!(form.frequency && form.durationDays);
      case 3:
        return (form.stakeSol ?? 0n) > 0n || (form.stakeUsdc ?? 0n) > 0n;
      case 4:
        return !!form.podSize;
      case 5:
        return understood;
      default:
        return false;
    }
  };

  const handleSubmit = () => {
    if (!canProceed()) return;
    createCommitment(form as CreateCommitmentInput, {
      onSuccess: (commitment) => {
        router.replace(`/commitment/${commitment.id}`);
      },
    });
  };

  const handleSolChange = (val: string) => {
    setSolInput(val);
    try {
      update({ stakeSol: solToLamports(val || '0') });
    } catch {
      // ignore invalid parse
    }
  };

  const handleUsdcChange = (val: string) => {
    setUsdcInput(val);
    try {
      update({ stakeUsdc: usdcToUnits(val || '0') });
    } catch {
      // ignore invalid parse
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-grove-bg">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <View className="flex-row items-center px-6 pt-4 pb-2 gap-3">
        <Pressable
          onPress={() => (step > 1 ? setStep(step - 1) : router.back())}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Text className="text-grove-primary text-xl">←</Text>
        </Pressable>
        <Text className="text-grove-text text-xl font-bold flex-1">
          {step === 1 && 'The Goal'}
          {step === 2 && 'Schedule'}
          {step === 3 && 'The Stake'}
          {step === 4 && 'Your Pod'}
          {step === 5 && 'Review & Commit'}
        </Text>
        <Text className="text-grove-textMuted text-sm">{step}/{TOTAL_STEPS}</Text>
      </View>

      {/* Progress dots */}
      <View className="flex-row px-6 gap-1 mb-4">
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <View
            key={i}
            className={`h-1 flex-1 rounded-full ${i < step ? 'bg-grove-primary' : 'bg-grove-border'}`}
          />
        ))}
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-6 pb-32" keyboardShouldPersistTaps="handled">

        {/* ═══════════════════════════════════════════════════════════════════
            STEP 1: THE GOAL
        ════════════════════════════════════════════════════════════════════ */}
        {step === 1 && (
          <View className="gap-4">
            <Text className="text-grove-text text-2xl font-bold">What's your goal?</Text>

            {/* Category icon grid */}
            <View className="flex-row flex-wrap gap-2">
              {Object.values(CommitmentCategory).map((cat) => {
                const meta = CATEGORY_METADATA[cat];
                const selected = form.category === cat;
                return (
                  <Pressable
                    key={cat}
                    className={`rounded-grove-sm px-3 py-2 border ${selected
                        ? 'bg-grove-primary/20 border-grove-primary'
                        : 'bg-grove-card border-grove-border'
                      }`}
                    onPress={() => update({ category: cat })}
                    accessibilityRole="button"
                    accessibilityLabel={meta.label}
                    accessibilityState={{ selected }}
                  >
                    <Text className="text-grove-text text-sm">{meta.emoji} {meta.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Title */}
            <View>
              <View className="flex-row justify-between mb-1">
                <Text className="text-grove-textSecondary font-medium">Commitment title</Text>
                <Text className="text-grove-textMuted text-xs">
                  {(form.title ?? '').length}/{COMMITMENT_TITLE_MAX_LENGTH}
                </Text>
              </View>
              <TextInput
                className="bg-grove-card text-grove-text rounded-grove p-4 border border-grove-border text-base"
                placeholder={
                  form.category
                    ? `e.g. ${CATEGORY_METADATA[form.category].description}`
                    : 'e.g. Run 5K every morning'
                }
                placeholderTextColor="#4B5563"
                value={form.title ?? ''}
                onChangeText={(t) => update({ title: t.slice(0, COMMITMENT_TITLE_MAX_LENGTH) })}
                maxLength={COMMITMENT_TITLE_MAX_LENGTH}
                accessibilityLabel="Commitment title"
              />
            </View>

            {/* Description */}
            <View>
              <View className="flex-row justify-between mb-1">
                <Text className="text-grove-textSecondary font-medium">Description</Text>
                <Text className="text-grove-textMuted text-xs">
                  {(form.description ?? '').length}/{COMMITMENT_DESCRIPTION_MAX_LENGTH}
                </Text>
              </View>
              <TextInput
                className="bg-grove-card text-grove-text rounded-grove p-4 border border-grove-border text-base"
                placeholder="Describe your goal and motivation…"
                placeholderTextColor="#4B5563"
                value={form.description ?? ''}
                onChangeText={(d) => update({ description: d.slice(0, COMMITMENT_DESCRIPTION_MAX_LENGTH) })}
                multiline
                numberOfLines={3}
                maxLength={COMMITMENT_DESCRIPTION_MAX_LENGTH}
                accessibilityLabel="Description"
              />
            </View>

            {/* Proof requirements */}
            <View>
              <Text className="text-grove-textSecondary font-medium mb-1">
                What counts as proof?
              </Text>
              <Text className="text-grove-textMuted text-xs mb-2">
                Be specific — your pod will judge based on this
              </Text>
              <TextInput
                className="bg-grove-card text-grove-text rounded-grove p-4 border border-grove-border text-base"
                placeholder={
                  form.category ? CATEGORY_PROOF_PLACEHOLDERS[form.category] : 'Describe your proof…'
                }
                placeholderTextColor="#4B5563"
                value={form.proofRequirements ?? ''}
                onChangeText={(p) => update({ proofRequirements: p })}
                multiline
                numberOfLines={3}
                accessibilityLabel="Proof requirements"
              />
            </View>
          </View>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            STEP 2: SCHEDULE
        ════════════════════════════════════════════════════════════════════ */}
        {step === 2 && (
          <View className="gap-5">
            <Text className="text-grove-text text-2xl font-bold">Set your schedule</Text>

            {/* Frequency */}
            <View>
              <Text className="text-grove-textSecondary font-medium mb-2">Frequency</Text>
              <View className="flex-row gap-2">
                {Object.values(CommitmentFrequency).map((freq) => {
                  const meta = FREQUENCY_METADATA[freq];
                  const selected = form.frequency === freq;
                  return (
                    <Pressable
                      key={freq}
                      className={`flex-1 py-3 rounded-grove border ${selected
                          ? 'bg-grove-primary/20 border-grove-primary'
                          : 'bg-grove-card border-grove-border'
                        }`}
                      onPress={() => update({ frequency: freq })}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                    >
                      <Text className={`text-center text-sm font-medium ${selected ? 'text-grove-primary' : 'text-grove-text'}`}>
                        {meta.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Duration */}
            <View>
              <Text className="text-grove-textSecondary font-medium mb-2">Duration</Text>
              <View className="flex-row flex-wrap gap-2">
                {VALID_DURATION_DAYS.map((d) => {
                  const checks = form.frequency
                    ? FREQUENCY_METADATA[form.frequency].checksPerDuration(d)
                    : d;
                  const skrTotal = SKR_REWARD_PER_CHECKIN_BY_DURATION[d] ?? 0n;
                  const totalSkr = skrTotal * BigInt(checks);
                  const selected = form.durationDays === d;
                  return (
                    <Pressable
                      key={d}
                      className={`rounded-grove p-3 border w-[30%] items-center ${selected
                          ? 'bg-grove-primary/20 border-grove-primary'
                          : 'bg-grove-card border-grove-border'
                        }`}
                      onPress={() => update({ durationDays: d })}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                    >
                      <Text className={`font-bold text-base ${selected ? 'text-grove-primary' : 'text-grove-text'}`}>
                        {d}d
                      </Text>
                      <Text className="text-grove-textMuted text-xs">{checks} check-ins</Text>
                      <Text className="text-grove-skr text-xs">
                        up to {formatSKR(totalSkr, 0)} SKR
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Daily deadline */}
            <View>
              <Text className="text-grove-textSecondary font-medium mb-1">Daily deadline (UTC hour)</Text>
              <Text className="text-grove-textMuted text-xs mb-2">
                Check-in must be submitted before this hour UTC each day
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {[20, 21, 22, 23].map((h) => (
                  <Pressable
                    key={h}
                    className={`px-4 py-2 rounded-grove border ${form.checkInDeadlineHour === h
                        ? 'bg-grove-primary/20 border-grove-primary'
                        : 'bg-grove-card border-grove-border'
                      }`}
                    onPress={() => update({ checkInDeadlineHour: h })}
                    accessibilityRole="button"
                  >
                    <Text className="text-grove-text">{h}:59 UTC</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            STEP 3: THE STAKE
        ════════════════════════════════════════════════════════════════════ */}
        {step === 3 && (
          <View className="gap-5">
            <View>
              <Text className="text-grove-text text-2xl font-bold">Set your stake</Text>
              <Text className="text-grove-textSecondary text-sm mt-1">
                Real money creates real accountability. Your stake returns in full on completion.
              </Text>
            </View>

            {/* SOL stake */}
            <View>
              <Text className="text-grove-textSecondary font-medium mb-2">◎ SOL stake</Text>
              <TextInput
                className="bg-grove-card text-grove-text rounded-grove p-4 border border-grove-border text-base"
                placeholder="0.00 SOL (e.g. 0.5)"
                placeholderTextColor="#4B5563"
                keyboardType="decimal-pad"
                value={solInput}
                onChangeText={handleSolChange}
                accessibilityLabel="SOL stake amount"
              />
            </View>

            {/* USDC stake */}
            <View>
              <Text className="text-grove-textSecondary font-medium mb-2">$ USDC stake</Text>
              <TextInput
                className="bg-grove-card text-grove-text rounded-grove p-4 border border-grove-border text-base"
                placeholder="0.00 USDC (e.g. 50)"
                placeholderTextColor="#4B5563"
                keyboardType="decimal-pad"
                value={usdcInput}
                onChangeText={handleUsdcChange}
                accessibilityLabel="USDC stake amount"
              />
            </View>

            {/* Slash % per miss */}
            <View>
              <Text className="text-grove-textSecondary font-medium mb-1">
                What happens if you miss?
              </Text>
              <Text className="text-grove-textMuted text-xs mb-2">Slash % per missed check-in</Text>
              <View className="flex-row gap-2">
                {VALID_SLASH_PERCENTS.map((p) => {
                  const selected = form.slashPercentPerMiss === p;
                  return (
                    <Pressable
                      key={p}
                      className={`flex-1 py-2 rounded-grove border ${selected
                          ? 'bg-grove-danger/20 border-grove-danger'
                          : 'bg-grove-card border-grove-border'
                        }`}
                      onPress={() => update({ slashPercentPerMiss: p })}
                      accessibilityRole="button"
                    >
                      <Text className={`text-center text-sm font-medium ${selected ? 'text-grove-danger' : 'text-grove-text'}`}>
                        {p}%
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Depletion preview */}
              {((form.stakeSol ?? 0n) > 0n || (form.stakeUsdc ?? 0n) > 0n) ? (
                <View className="mt-3 gap-1">
                  {[1, 2, 3].map((n) => {
                    const remaining = slashMissCount(n);
                    const parts: string[] = [];
                    if ((form.stakeSol ?? 0n) > 0n) parts.push(`${formatSol(remaining.sol, 3)} SOL`);
                    if ((form.stakeUsdc ?? 0n) > 0n) parts.push(`$${formatUsdc(remaining.usdc, 2)} USDC`);
                    return (
                      <Text key={n} className="text-grove-textMuted text-xs">
                        After {n} miss{n > 1 ? 'es' : ''}: {parts.join(' + ')} remaining
                      </Text>
                    );
                  })}
                </View>
              ) : null}
            </View>

            {/* Slash destination */}
            <View>
              <Text className="text-grove-textSecondary font-medium mb-2">Slashed funds go to</Text>
              <View className="gap-2">
                {[
                  { val: SlashDestination.POD_SPLIT, label: '🤝 Split to pod members', desc: 'Your pod earns from your misses' },
                  { val: SlashDestination.CHARITY, label: '❤️ Donate to charity', desc: 'Choose an approved charity' },
                  { val: SlashDestination.BURN, label: '🔥 Burn', desc: 'Permanently destroyed' },
                ].map(({ val, label, desc }) => {
                  const selected = form.slashDestination === val;
                  return (
                    <Pressable
                      key={val}
                      className={`p-3 rounded-grove border ${selected ? 'bg-grove-primary/20 border-grove-primary' : 'bg-grove-card border-grove-border'
                        }`}
                      onPress={() => update({ slashDestination: val })}
                      accessibilityRole="button"
                    >
                      <Text className="text-grove-text font-medium">{label}</Text>
                      <Text className="text-grove-textMuted text-xs">{desc}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Charity picker */}
            {form.slashDestination === SlashDestination.CHARITY && (
              <View>
                <Text className="text-grove-textSecondary font-medium mb-2">Choose charity</Text>
                {APPROVED_CHARITIES.map((charity) => {
                  const selected = form.charityAddress === charity.address;
                  return (
                    <Pressable
                      key={charity.address}
                      className={`p-3 rounded-grove border mb-2 ${selected ? 'bg-grove-primary/20 border-grove-primary' : 'bg-grove-card border-grove-border'
                        }`}
                      onPress={() => update({ charityAddress: charity.address })}
                      accessibilityRole="button"
                    >
                      <Text className="text-grove-text font-medium">{charity.name}</Text>
                      <Text className="text-grove-textMuted text-xs">{charity.description}</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {/* Summary card */}
            <View className="bg-grove-card rounded-grove p-4 border border-grove-border">
              <Text className="text-grove-textMuted text-xs font-semibold mb-2">STAKE SUMMARY</Text>
              {(form.stakeSol ?? 0n) > 0n && (
                <Text className="text-grove-text mb-0.5">◎ {formatSol(form.stakeSol ?? 0n)} SOL</Text>
              )}
              {(form.stakeUsdc ?? 0n) > 0n && (
                <Text className="text-grove-text mb-0.5">${formatUsdc(form.stakeUsdc ?? 0n)} USDC</Text>
              )}
              {form.durationDays && totalCheckIns > 0 && (
                <Text className="text-grove-skr text-sm mt-1">
                  Earn up to {formatSKR(totalSkrReward, 1)} $SKR on completion
                </Text>
              )}
              <Text className="text-grove-textMuted text-xs mt-1">Protocol fee: 1% of stake</Text>
            </View>
          </View>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            STEP 4: YOUR POD
        ════════════════════════════════════════════════════════════════════ */}
        {step === 4 && (
          <View className="gap-4">
            <View>
              <Text className="text-grove-text text-2xl font-bold">Your accountability pod</Text>
              <Text className="text-grove-textSecondary text-sm mt-1">
                Your pod verifies your daily check-ins. Choose your pod size.
              </Text>
            </View>

            {VALID_POD_SIZES.map((size) => {
              const selected = form.podSize === size;
              const requiredApprovals = Math.ceil(size / 2);
              return (
                <Pressable
                  key={size}
                  className={`p-4 rounded-grove border ${selected
                      ? 'bg-grove-primary/20 border-grove-primary'
                      : 'bg-grove-card border-grove-border'
                    }`}
                  onPress={() => update({ podSize: size })}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <View className="flex-row items-center justify-between">
                    <Text className={`font-bold text-lg ${selected ? 'text-grove-primary' : 'text-grove-text'}`}>
                      {size} members
                    </Text>
                    <Text className="text-grove-textMuted text-sm">
                      {requiredApprovals} of {size - 1} approvals required
                    </Text>
                  </View>
                  <Text className="text-grove-textMuted text-xs mt-0.5">
                    {size - 1} accountability partner{size > 2 ? 's' : ''}
                  </Text>

                  {/* Avatar ring preview */}
                  <View className="flex-row mt-2">
                    {Array.from({ length: size }).map((_, i) => (
                      <View
                        key={i}
                        className="w-8 h-8 rounded-full bg-grove-border border-2 border-grove-bg items-center justify-center"
                        style={{ marginLeft: i > 0 ? -8 : 0 }}
                      >
                        <Text className="text-xs">{i === 0 ? '👤' : '+'}</Text>
                      </View>
                    ))}
                  </View>
                </Pressable>
              );
            })}

            <View className="bg-grove-card/50 rounded-grove p-3 border border-grove-border">
              <Text className="text-grove-textMuted text-xs">
                💡 After creating the commitment, you'll invite pod members by wallet address or share a deep link.
              </Text>
            </View>
          </View>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            STEP 5: REVIEW & COMMIT
        ════════════════════════════════════════════════════════════════════ */}
        {step === 5 && (
          <View className="gap-4">
            <Text className="text-grove-text text-2xl font-bold">Review your commitment</Text>

            {/* Summary card */}
            <View className="bg-grove-card rounded-grove p-4 border border-grove-border gap-3">
              {/* Goal */}
              <View>
                <Text className="text-grove-textMuted text-xs font-semibold">GOAL</Text>
                <Text className="text-grove-text font-semibold mt-0.5">
                  {form.category ? CATEGORY_METADATA[form.category].emoji : ''} {form.title}
                </Text>
                <Text className="text-grove-textSecondary text-sm mt-0.5">{form.description}</Text>
              </View>

              <View className="h-px bg-grove-border" />

              {/* Schedule */}
              <View>
                <Text className="text-grove-textMuted text-xs font-semibold">SCHEDULE</Text>
                <Text className="text-grove-text mt-0.5">
                  {form.frequency ? FREQUENCY_METADATA[form.frequency].label : ''} · {form.durationDays} days · {totalCheckIns} check-ins
                </Text>
                <Text className="text-grove-textSecondary text-sm">
                  Deadline: {form.checkInDeadlineHour}:59 UTC daily
                </Text>
              </View>

              <View className="h-px bg-grove-border" />

              {/* Stake */}
              <View>
                <Text className="text-grove-textMuted text-xs font-semibold">STAKE</Text>
                {(form.stakeSol ?? 0n) > 0n && (
                  <Text className="text-grove-text mt-0.5">◎ {formatSol(form.stakeSol ?? 0n)} SOL</Text>
                )}
                {(form.stakeUsdc ?? 0n) > 0n && (
                  <Text className="text-grove-text mt-0.5">${formatUsdc(form.stakeUsdc ?? 0n)} USDC</Text>
                )}
                <Text className="text-grove-danger text-sm mt-1">
                  Miss 1 check-in → lose {form.slashPercentPerMiss}% to{' '}
                  {form.slashDestination === SlashDestination.POD_SPLIT ? 'your pod' :
                    form.slashDestination === SlashDestination.CHARITY ? 'charity' : 'burn 🔥'}
                </Text>
              </View>

              <View className="h-px bg-grove-border" />

              {/* Rewards */}
              <View>
                <Text className="text-grove-textMuted text-xs font-semibold">REWARDS</Text>
                <Text className="text-grove-skr font-semibold mt-0.5">
                  Complete all → earn up to {formatSKR(totalSkrReward, 1)} $SKR
                </Text>
                {form.durationDays && (
                  <RewardRateDisplay durationDays={form.durationDays} totalCheckIns={totalCheckIns} />
                )}
              </View>

              <View className="h-px bg-grove-border" />

              {/* Pod */}
              <View>
                <Text className="text-grove-textMuted text-xs font-semibold">POD</Text>
                <Text className="text-grove-text mt-0.5">
                  {form.podSize} members · {form.podSize ? Math.ceil(form.podSize / 2) : 0} approvals required
                </Text>
              </View>
            </View>

            {/* SKR context */}
            <View className="bg-grove-skr/10 rounded-grove p-3 border border-grove-skr/30">
              <Text className="text-grove-skr text-xs leading-relaxed">
                $SKR is the official token of Solana Mobile. Earned $SKR can be staked at stake.solanamobile.com for additional Guardian delegation rewards.
              </Text>
            </View>

            {/* Understanding checkbox */}
            <Pressable
              className="flex-row items-start gap-3 bg-grove-card rounded-grove p-4 border border-grove-border"
              onPress={() => setUnderstood((u) => !u)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: understood }}
            >
              <View
                className={`w-5 h-5 rounded border-2 mt-0.5 items-center justify-center ${understood ? 'bg-grove-primary border-grove-primary' : 'border-grove-border'
                  }`}
              >
                {understood && <Text className="text-white text-xs font-bold">✓</Text>}
              </View>
              <Text className="text-grove-text text-sm flex-1">
                I understand this is a real financial commitment and my stake may be slashed if I miss check-ins.
              </Text>
            </Pressable>

            {error && (
              <Text className="text-red-400 text-sm text-center">{(error as Error).message}</Text>
            )}

            <Pressable
              className={`rounded-grove py-4 items-center ${understood && !isPending ? 'bg-grove-primary active:opacity-80' : 'bg-grove-primary/50'
                }`}
              onPress={handleSubmit}
              disabled={!understood || isPending}
              accessibilityRole="button"
              accessibilityLabel="Create commitment"
            >
              {isPending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white font-bold text-lg">🌱 Create Commitment</Text>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* ── Next / Continue button ─────────────────────────────────────────── */}
      {step < TOTAL_STEPS && (
        <View className="px-6 pb-8 pt-2">
          <Pressable
            className={`rounded-grove py-4 items-center ${canProceed() ? 'bg-grove-primary active:opacity-80' : 'bg-grove-primary/40'
              }`}
            onPress={() => canProceed() && setStep(step + 1)}
            disabled={!canProceed()}
            accessibilityRole="button"
            accessibilityLabel="Continue to next step"
          >
            <Text className="text-white font-bold text-lg">Continue →</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}
