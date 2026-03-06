/**
 * Daily check-in screen — the ceremonial daily habit loop.
 *
 * States:
 *  1. CHECK-IN OPEN   — ProofCamera capture interface
 *  2. PREVIEW         — review captured proof before submitting
 *  3. SUBMITTING      — upload + sign + confirm
 *  4. SUBMITTED       — awaiting pod verification
 *  5. ALREADY SUBMITTED — today's done
 *  6. MISSED          — window closed, slash pending
 *  7. APPROVED        — pod approved, green celebration
 *  8. REJECTED        — pod rejected with reason
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  SafeAreaView,
  TextInput,
  ActivityIndicator,
  ScrollView,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ProofCamera } from '../../../src/components/checkin/ProofCamera';
import { CheckInTimer } from '../../../src/components/checkin/CheckInTimer';
import { useCheckIn } from '../../../src/hooks/commitment/useCheckIn';
import { useCommitment } from '../../../src/hooks/commitment/useCommitment';
import { formatSKR } from '../../../src/utils/tokens';

import { CheckInStatus, CommitmentStatus } from '../../../src/types/commitment.types';

/** Derive today's check-in deadline ISO string for a commitment */
function todayDeadlineIso(deadlineHour: number): string {
  const d = new Date();
  d.setUTCHours(deadlineHour, 59, 59, 999);
  return d.toISOString();
}

/** Daily check-in screen with full 8-state flow */
export default function CheckInScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const { commitment, isLoading: commitmentLoading, todaysCheckIn } = useCommitment(id ?? '');
  const { submitCheckIn, uploadProgress, checkInState, error, reset } = useCheckIn();

  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [capturedType, setCapturedType] = useState<'photo' | 'video'>('photo');
  const [note, setNote] = useState('');

  // ── Derive screen state ────────────────────────────────────────────────────

  const screenState = (() => {
    if (!commitment) return 'loading';

    // Terminal states from hook
    if (checkInState === 'success') return 'submitted';
    if (checkInState === 'uploading' || checkInState === 'building_tx' || checkInState === 'signing' || checkInState === 'confirming') return 'submitting';

    // Check today's existing record
    if (todaysCheckIn) {
      if (todaysCheckIn.status === CheckInStatus.APPROVED) return 'approved';
      if (todaysCheckIn.status === CheckInStatus.REJECTED) return 'rejected';
      if (todaysCheckIn.status === CheckInStatus.SUBMITTED) return 'already_submitted';
    }

    // Window check
    const now = new Date();
    const deadline = new Date();
    deadline.setUTCHours(commitment.checkInDeadlineHour, 59, 59, 999);
    if (now > deadline) return 'missed';

    if (commitment.status !== CommitmentStatus.ACTIVE) return 'missed';

    // Preview captured media
    if (capturedUri) return 'preview';

    return 'open';
  })();

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleCapture = (uri: string, type: 'photo' | 'video') => {
    setCapturedUri(uri);
    setCapturedType(type);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleRetake = () => {
    setCapturedUri(null);
    reset();
  };

  const handleSubmit = () => {
    if (!commitment || !capturedUri) return;
    void submitCheckIn({
      commitment,
      proofUri: capturedUri,
      mediaType: capturedType,
      note: note.trim() || undefined,
    });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  if (commitmentLoading || screenState === 'loading') {
    return (
      <SafeAreaView className="flex-1 bg-grove-bg items-center justify-center">
        <ActivityIndicator size="large" color="#22C55E" />
      </SafeAreaView>
    );
  }

  if (!commitment) {
    return (
      <SafeAreaView className="flex-1 bg-grove-bg items-center justify-center px-6">
        <Text className="text-grove-text text-center">Commitment not found.</Text>
        <Pressable className="mt-4" onPress={() => router.back()} accessibilityRole="button">
          <Text className="text-grove-primary">← Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const deadlineIso = todayDeadlineIso(commitment.checkInDeadlineHour);
  const checkInNum = commitment.completedCheckIns + 1;

  // ── STATE: APPROVED ─────────────────────────────────────────────────────────
  if (screenState === 'approved') {
    return (
      <SafeAreaView className="flex-1 bg-grove-bg items-center justify-center px-6">
        <Text className="text-7xl mb-4">🌿</Text>
        <Text className="text-grove-primary text-3xl font-bold mb-2">Approved!</Text>
        <Text className="text-grove-textSecondary text-center mb-6">
          Your pod verified your check-in. Keep the streak going!
        </Text>
        <Text className="text-grove-skr text-lg font-semibold mb-8">
          +{formatSKR(commitment.skrRewardPerCheckin)} $SKR earned
        </Text>
        <Pressable
          className="bg-grove-primary rounded-grove py-4 px-8"
          onPress={() => router.back()}
          accessibilityRole="button"
        >
          <Text className="text-white font-bold text-base">Back to commitment</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // ── STATE: REJECTED ─────────────────────────────────────────────────────────
  if (screenState === 'rejected') {
    // Rejection reason comes from the vote record (not proofNote which is the submitter's note)
    // We show a generic message here since the vote details are in the verification_votes table
    const rejectionNote = todaysCheckIn?.proofNote ?? null;
    return (
      <SafeAreaView className="flex-1 bg-grove-bg items-center justify-center px-6">
        <Text className="text-7xl mb-4">❌</Text>
        <Text className="text-grove-danger text-3xl font-bold mb-2">Rejected</Text>
        <Text className="text-grove-textSecondary text-center mb-3">
          Your pod rejected today's check-in. Check the commitment detail for the reason.
        </Text>
        {rejectionNote ? (
          <View className="bg-grove-card rounded-grove p-4 w-full mb-8 border border-grove-danger/30">
            <Text className="text-grove-textMuted text-xs mb-1">Your note</Text>
            <Text className="text-grove-text">{rejectionNote}</Text>
          </View>
        ) : <View className="mb-8" />}
        <Pressable
          className="bg-grove-primary rounded-grove py-4 px-8"
          onPress={() => router.back()}
          accessibilityRole="button"
        >
          <Text className="text-white font-bold text-base">Back to commitment</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // ── STATE: ALREADY SUBMITTED ────────────────────────────────────────────────
  if (screenState === 'already_submitted') {
    return (
      <SafeAreaView className="flex-1 bg-grove-bg items-center justify-center px-6">
        <Text className="text-7xl mb-4">✅</Text>
        <Text className="text-grove-text text-2xl font-bold mb-2">Already done today!</Text>
        <Text className="text-grove-textSecondary text-center mb-4">
          Your check-in is awaiting pod verification.
        </Text>
        <CheckInTimer deadlineIso={deadlineIso} className="mb-8" />
        <Pressable
          className="bg-grove-card rounded-grove py-4 px-8 border border-grove-border"
          onPress={() => router.back()}
          accessibilityRole="button"
        >
          <Text className="text-grove-text font-semibold">Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // ── STATE: MISSED ───────────────────────────────────────────────────────────
  if (screenState === 'missed') {
    return (
      <SafeAreaView className="flex-1 bg-grove-bg items-center justify-center px-6">
        <Text className="text-7xl mb-4">⏰</Text>
        <Text className="text-grove-danger text-2xl font-bold mb-2">Window Closed</Text>
        <Text className="text-grove-textSecondary text-center mb-4">
          Today's check-in window has passed. Your stake is at risk.
        </Text>
        <Pressable
          className="bg-grove-card rounded-grove py-4 px-8 border border-grove-border mt-4"
          onPress={() => router.back()}
          accessibilityRole="button"
        >
          <Text className="text-grove-text font-semibold">Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // ── STATE: SUBMITTED (success after this session) ───────────────────────────
  if (screenState === 'submitted') {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    return (
      <SafeAreaView className="flex-1 bg-grove-bg items-center justify-center px-6">
        <Text className="text-7xl mb-4">🌱</Text>
        <Text className="text-grove-primary text-2xl font-bold mb-2">Check-in submitted!</Text>
        <Text className="text-grove-textSecondary text-center mb-2">
          Your pod will verify it within 24 hours.
        </Text>
        <Text className="text-grove-skr text-base font-medium mb-8">
          Streak: {commitment.currentStreak + 1} 🔥
        </Text>
        <Pressable
          className="bg-grove-primary rounded-grove py-4 px-8"
          onPress={() => router.back()}
          accessibilityRole="button"
        >
          <Text className="text-white font-bold text-base">Back to commitment</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // ── STATE: SUBMITTING ────────────────────────────────────────────────────────
  if (screenState === 'submitting') {
    const stateLabel: Record<string, string> = {
      uploading: 'Uploading proof…',
      building_tx: 'Building transaction…',
      signing: 'Signing with Seed Vault…',
      confirming: 'Confirming on-chain…',
    };
    return (
      <SafeAreaView className="flex-1 bg-grove-bg items-center justify-center px-6">
        <ActivityIndicator size="large" color="#22C55E" />
        <Text className="text-grove-text font-semibold mt-4 mb-2">
          {stateLabel[checkInState] ?? 'Processing…'}
        </Text>
        {checkInState === 'uploading' && (
          <View className="w-full mt-2">
            <View className="h-1.5 bg-grove-border rounded-full overflow-hidden">
              <View
                className="h-full bg-grove-primary rounded-full"
                style={{ width: `${uploadProgress}%` }}
              />
            </View>
            <Text className="text-grove-textMuted text-xs text-center mt-1">
              {uploadProgress}%
            </Text>
          </View>
        )}
      </SafeAreaView>
    );
  }

  // ── STATE: PREVIEW ────────────────────────────────────────────────────────────
  if (screenState === 'preview' && capturedUri) {
    return (
      <SafeAreaView className="flex-1 bg-grove-bg">
        {/* Header */}
        <View className="flex-row items-center px-6 pt-4 pb-2 gap-3">
          <Pressable onPress={handleRetake} accessibilityRole="button">
            <Text className="text-grove-primary text-xl">←</Text>
          </Pressable>
          <Text className="text-grove-text text-xl font-bold">Review Proof</Text>
        </View>

        <ScrollView className="flex-1" contentContainerClassName="px-6 pb-32">
          {/* Proof preview */}
          {capturedType === 'photo' ? (
            <Image
              source={{ uri: capturedUri }}
              className="w-full rounded-grove mb-4"
              style={{ aspectRatio: 3 / 4 }}
              resizeMode="cover"
              accessibilityLabel="Captured proof photo"
            />
          ) : (
            <View className="w-full rounded-grove mb-4 bg-grove-card items-center justify-center" style={{ aspectRatio: 9 / 16 }}>
              <Text className="text-grove-textSecondary">🎥 Video captured</Text>
              <Text className="text-grove-textMuted text-xs mt-1">{capturedUri.split('/').pop()}</Text>
            </View>
          )}

          {/* Check-in info */}
          <View className="bg-grove-card rounded-grove p-4 mb-4 border border-grove-border">
            <Text className="text-grove-text font-semibold">{commitment.title}</Text>
            <Text className="text-grove-textMuted text-sm mt-0.5">
              Check-in #{checkInNum} of {commitment.totalCheckInsRequired}
            </Text>
          </View>

          {/* Optional note */}
          <TextInput
            className="bg-grove-card text-grove-text rounded-grove p-3 border border-grove-border mb-4"
            placeholder="Add a note (optional, 250 chars)"
            placeholderTextColor="#4B5563"
            value={note}
            onChangeText={(t) => setNote(t.slice(0, 250))}
            multiline
            maxLength={250}
            accessibilityLabel="Check-in note"
          />

          {/* Proof requirements reminder */}
          <View className="bg-grove-card/50 rounded-grove p-3 mb-4 border border-grove-border">
            <Text className="text-grove-textMuted text-xs font-semibold mb-1">Requirements</Text>
            <Text className="text-grove-textSecondary text-sm">{commitment.proofRequirements}</Text>
          </View>

          {error && (
            <Text className="text-red-400 text-sm text-center mb-4">{error.message}</Text>
          )}
        </ScrollView>

        {/* Bottom actions */}
        <View className="px-6 pb-8 gap-3">
          <Pressable
            className="bg-grove-primary rounded-grove py-4 items-center active:opacity-80"
            onPress={handleSubmit}
            accessibilityRole="button"
            accessibilityLabel="Submit check-in"
          >
            <Text className="text-white font-bold text-lg">Submit Check-in ✓</Text>
          </Pressable>
          <Pressable
            className="bg-grove-card rounded-grove py-3 items-center border border-grove-border active:opacity-80"
            onPress={handleRetake}
            accessibilityRole="button"
          >
            <Text className="text-grove-textSecondary">Retake</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── STATE: OPEN (camera) ──────────────────────────────────────────────────────
  return (
    <SafeAreaView className="flex-1 bg-black">
      {/* Header overlay */}
      <View className="absolute top-0 left-0 right-0 z-10 flex-row items-center px-4 pt-4 pb-2 bg-black/40">
        <Pressable onPress={() => router.back()} accessibilityRole="button">
          <Text className="text-white text-xl mr-3">←</Text>
        </Pressable>
        <View className="flex-1">
          <Text className="text-white font-bold" numberOfLines={1}>{commitment.title}</Text>
          <Text className="text-gray-300 text-xs">
            Check-in #{checkInNum} of {commitment.totalCheckInsRequired}
          </Text>
        </View>
        <CheckInTimer deadlineIso={deadlineIso} />
      </View>

      {/* Camera */}
      <ProofCamera
        proofRequirements={commitment.proofRequirements}
        onCapture={handleCapture}
      />
    </SafeAreaView>
  );
}
