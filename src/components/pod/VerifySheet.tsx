/**
 * VerifySheet — bottom sheet for approving or rejecting a pod member's check-in.
 *
 * Layout:
 *  1. Full-width proof image (pinch-to-zoom ready) or video indicator
 *  2. Commitment title + proof requirements
 *  3. Voting deadline countdown
 *  4. APPROVE button (green, full-width, Seed Vault signs invisibly)
 *  5. REJECT button (red, smaller) → sub-form with reason presets + custom input
 *  6. Skip: "I'm unsure"
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  TextInput,
  Image,
  ActivityIndicator,
  ScrollView,
  Modal,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { CheckInTimer } from '../checkin/CheckInTimer';
import { useVerifyCheckIn } from '../../hooks/pod/useVerifyCheckIn';
import type { PendingVerification } from '../../types/pod.types';

const REJECTION_PRESETS = [
  'Proof not visible',
  'Wrong activity',
  "Doesn't meet criteria",
] as const;

export interface VerifySheetProps {
  verification: PendingVerification;
  visible: boolean;
  onClose: () => void;
}

/**
 * Bottom-sheet for viewing proof and casting an approve / reject vote.
 */
export function VerifySheet({ verification, visible, onClose }: VerifySheetProps): React.JSX.Element {
  const { verify, verifyState } = useVerifyCheckIn();

  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);

  const isPending = verifyState === 'pending';
  const proofUri = verification.checkInRecord.proofMediaUri;
  const isVideo = verification.checkInRecord.proofMediaType === 'video';

  const finalReason = selectedPreset === 'Custom' ? rejectionReason : (selectedPreset ?? rejectionReason);

  const handleApprove = async () => {
    await verify({
      checkInRecordId: verification.checkInRecord.id,
      checkInRecordAddress: verification.checkInRecord.onChainAddress,
      commitmentAddress: verification.commitment.onChainAddress,
      approve: true,
      rejectionReason: null,
    });
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onClose();
  };

  const handleReject = async () => {
    if (!finalReason.trim()) return;
    await verify({
      checkInRecordId: verification.checkInRecord.id,
      checkInRecordAddress: verification.checkInRecord.onChainAddress,
      commitmentAddress: verification.commitment.onChainAddress,
      approve: false,
      rejectionReason: finalReason.trim(),
    });
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    onClose();
  };

  const handleSkip = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onClose();
  };

  const resetReject = () => {
    setShowRejectForm(false);
    setRejectionReason('');
    setSelectedPreset(null);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
      accessibilityViewIsModal
    >
      {/* Backdrop */}
      <Pressable
        className="flex-1 bg-black/60"
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close verification sheet"
      />

      {/* Sheet (70% height) */}
      <View className="bg-grove-bg rounded-t-3xl" style={{ maxHeight: '75%' }}>
        {/* Drag handle */}
        <View className="items-center pt-3 pb-1">
          <View className="w-10 h-1 rounded-full bg-grove-border" />
        </View>

        <ScrollView className="flex-1" bounces={false} showsVerticalScrollIndicator={false}>
          {/* ── Proof media ──────────────────────────────────────────────── */}
          {proofUri ? (
            isVideo ? (
              <View className="mx-4 rounded-grove bg-grove-card items-center justify-center mb-4"
                style={{ aspectRatio: 9 / 16, maxHeight: 240 }}>
                <Text className="text-5xl mb-2">🎥</Text>
                <Text className="text-grove-textSecondary text-sm">Video proof</Text>
              </View>
            ) : (
              <Image
                source={{ uri: proofUri }}
                className="mx-4 rounded-grove mb-4"
                style={{ aspectRatio: 4 / 3 }}
                resizeMode="cover"
                accessibilityLabel="Check-in proof photo"
              />
            )
          ) : (
            <View className="mx-4 h-40 rounded-grove bg-grove-card items-center justify-center mb-4">
              <Text className="text-grove-textMuted text-sm">No proof media attached</Text>
            </View>
          )}

          {/* ── Meta info ────────────────────────────────────────────────── */}
          <View className="px-5 mb-4">
            <Text className="text-grove-text font-bold text-lg mb-0.5" numberOfLines={2}>
              {verification.commitment.title}
            </Text>
            <Text className="text-grove-textSecondary text-sm mb-1">
              by {verification.submittedBy.displayName}
            </Text>

            <View className="bg-grove-card/60 rounded-grove p-3 mb-3 border border-grove-border">
              <Text className="text-grove-textMuted text-xs font-semibold mb-1">Requirements</Text>
              <Text className="text-grove-textSecondary text-sm">
                {verification.commitment.proofRequirements}
              </Text>
            </View>

            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-grove-textMuted text-xs">
                {verification.approvalsReceived}/{verification.approvalsNeeded} approvals
              </Text>
              <CheckInTimer deadlineIso={verification.votingDeadline} />
            </View>
          </View>

          {/* ── Reject form ───────────────────────────────────────────────── */}
          {showRejectForm && (
            <View className="px-5 mb-4 border-t border-grove-border pt-4">
              <Text className="text-grove-text font-semibold mb-3">Why are you rejecting?</Text>

              {/* Presets */}
              <View className="gap-2 mb-3">
                {[...REJECTION_PRESETS, 'Custom'].map((preset) => (
                  <Pressable
                    key={preset}
                    className={`rounded-grove p-3 border ${
                      selectedPreset === preset
                        ? 'bg-red-500/20 border-red-500'
                        : 'bg-grove-card border-grove-border'
                    }`}
                    onPress={() => setSelectedPreset(preset)}
                    accessibilityRole="button"
                  >
                    <Text className="text-grove-text text-sm">{preset}</Text>
                  </Pressable>
                ))}
              </View>

              {/* Custom input */}
              {selectedPreset === 'Custom' && (
                <TextInput
                  className="bg-grove-card text-grove-text rounded-grove p-3 border border-grove-border mb-3"
                  placeholder="Describe the issue (required)"
                  placeholderTextColor="#4B5563"
                  value={rejectionReason}
                  onChangeText={(t) => setRejectionReason(t.slice(0, 200))}
                  multiline
                  maxLength={200}
                  autoFocus
                  accessibilityLabel="Rejection reason"
                />
              )}

              <View className="flex-row gap-3 mb-2">
                <Pressable
                  className="flex-1 bg-grove-card rounded-grove py-3 items-center border border-grove-border"
                  onPress={resetReject}
                  accessibilityRole="button"
                >
                  <Text className="text-grove-textSecondary">Cancel</Text>
                </Pressable>
                <Pressable
                  className={`flex-1 rounded-grove py-3 items-center ${
                    finalReason.trim() ? 'bg-red-500' : 'bg-red-500/40'
                  }`}
                  onPress={() => void handleReject()}
                  disabled={!finalReason.trim() || isPending}
                  accessibilityRole="button"
                  accessibilityLabel="Confirm rejection"
                >
                  {isPending ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text className="text-white font-semibold">Submit Rejection</Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>

        {/* ── Action buttons ────────────────────────────────────────────── */}
        {!showRejectForm && (
          <View className="px-5 pb-8 pt-2 gap-3">
            {/* APPROVE */}
            <Pressable
              className="bg-grove-primary rounded-grove py-4 items-center active:opacity-80"
              onPress={() => void handleApprove()}
              disabled={isPending}
              accessibilityRole="button"
              accessibilityLabel="Approve check-in"
            >
              {isPending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white font-bold text-lg">✓ Approve</Text>
              )}
            </Pressable>

            {/* REJECT + SKIP row */}
            <View className="flex-row gap-3">
              <Pressable
                className="flex-1 bg-red-500/20 rounded-grove py-3 items-center border border-red-500/40 active:opacity-80"
                onPress={() => setShowRejectForm(true)}
                disabled={isPending}
                accessibilityRole="button"
                accessibilityLabel="Reject check-in"
              >
                <Text className="text-red-400 font-semibold">✗ Reject</Text>
              </Pressable>
              <Pressable
                className="flex-1 bg-grove-card rounded-grove py-3 items-center border border-grove-border active:opacity-80"
                onPress={handleSkip}
                disabled={isPending}
                accessibilityRole="button"
                accessibilityLabel="Skip this verification"
              >
                <Text className="text-grove-textSecondary text-sm">I'm unsure</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}
