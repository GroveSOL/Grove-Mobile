/**
 * Verify a friend's check-in proof.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  SafeAreaView,
  TextInput,
  Image,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useVerifyCheckIn } from '../../../src/hooks/pod/useVerifyCheckIn';
import { usePendingVerifications } from '../../../src/hooks/pod/usePendingVerifications';
import { formatCountdown } from '../../../src/utils/time';

/** Verify a friend's check-in proof screen */
export default function VerifyCheckInScreen(): React.JSX.Element {
  const { checkInId } = useLocalSearchParams<{ checkInId: string }>();
  const router = useRouter();
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  const { verifications } = usePendingVerifications();
  const verification = verifications.find((v) => v.checkInRecord.id === checkInId);
  const { verify, verifyState, error: verifyError } = useVerifyCheckIn();
  const isPending = verifyState === 'pending';


  const handleApprove = async () => {
    if (!verification) return;
    try {
      await verify({
        checkInRecordId: verification.checkInRecord.id,
        checkInRecordAddress: verification.checkInRecord.onChainAddress,
        commitmentAddress: verification.commitment.onChainAddress,
        approve: true,
        rejectionReason: null,
      });
      router.back();
    } catch {
      // Error handled by hook state
    }
  };


  const handleReject = async () => {
    if (!verification) return;
    try {
      await verify({
        checkInRecordId: verification.checkInRecord.id,
        checkInRecordAddress: verification.checkInRecord.onChainAddress,
        commitmentAddress: verification.commitment.onChainAddress,
        approve: false,
        rejectionReason: rejectionReason.trim() || null,
      });
      router.back();
    } catch {
      // Error handled by hook state
    }
  };


  if (!verification) {
    return (
      <SafeAreaView className="flex-1 bg-grove-bg items-center justify-center">
        <Text className="text-grove-textSecondary">Verification not found</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-grove-bg">
      <View className="flex-row items-center px-6 pt-4 pb-2 gap-3">
        <Pressable onPress={() => router.back()} accessibilityRole="button">
          <Text className="text-grove-primary text-xl">←</Text>
        </Pressable>
        <Text className="text-grove-text text-xl font-bold">Verify Check-in</Text>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-6 pb-32">
        {/* Commitment info */}
        <View className="bg-grove-card rounded-grove p-4 mb-4 border border-grove-border">
          <Text className="text-grove-text font-semibold">{verification.commitment.title}</Text>
          <Text className="text-grove-textMuted text-xs mt-0.5">
            by {verification.submittedBy.displayName}
          </Text>
        </View>

        {/* Deadline */}
        <View className="flex-row items-center mb-4">
          <Text className={`text-sm font-medium ${verification.isUrgent ? 'text-grove-danger' : 'text-grove-textSecondary'}`}>
            ⏰ {formatCountdown(verification.votingDeadline)} remaining
          </Text>
        </View>

        {/* Proof media */}
        {verification.checkInRecord.proofMediaUri && (
          <View className="rounded-grove overflow-hidden mb-4">
            <Image
              source={{ uri: verification.checkInRecord.proofMediaUri }}
              className="w-full h-72"
              resizeMode="cover"
              accessibilityLabel="Check-in proof photo"
            />
          </View>
        )}

        {/* Proof note */}
        {verification.checkInRecord.proofNote && (
          <View className="bg-grove-card rounded-grove p-3 mb-4 border border-grove-border">
            <Text className="text-grove-textMuted text-xs mb-1">Note</Text>
            <Text className="text-grove-text">{verification.checkInRecord.proofNote}</Text>
          </View>
        )}

        {/* Proof requirements */}
        <View className="bg-grove-card rounded-grove p-3 mb-4 border border-grove-border">
          <Text className="text-grove-textMuted text-xs mb-1">Required proof</Text>
          <Text className="text-grove-textSecondary text-sm">
            {verification.commitment.proofRequirements}
          </Text>
        </View>

        {/* Reject form */}
        {showRejectForm && (
          <TextInput
            className="bg-grove-card text-grove-text rounded-grove p-3 border border-grove-border mb-4"
            placeholder="Reason for rejection (optional)"
            placeholderTextColor="#4B5563"
            value={rejectionReason}
            onChangeText={setRejectionReason}
            multiline
          />
        )}

        {verifyError ? (
          <Text className="text-red-400 text-sm mb-4">{verifyError}</Text>
        ) : null}


        {/* Vote buttons */}
        {!verification.myVote ? (
          <View className="flex-row gap-3">
            <Pressable
              className="flex-1 bg-grove-danger/20 border border-grove-danger/40 rounded-grove py-4 items-center active:opacity-70"
              onPress={() => {
                if (!showRejectForm) {
                  setShowRejectForm(true);
                } else {
                  void handleReject();
                }
              }}
              disabled={isPending}
            >
              {isPending && showRejectForm ? (
                <ActivityIndicator color="#EF4444" />
              ) : (
                <Text className="text-grove-danger font-semibold">👎 Reject</Text>
              )}
            </Pressable>
            <Pressable
              className="flex-1 bg-grove-primary/20 border border-grove-primary/40 rounded-grove py-4 items-center active:opacity-70"
              onPress={handleApprove}
              disabled={isPending}
            >
              {isPending && !showRejectForm ? (
                <ActivityIndicator color="#22C55E" />
              ) : (
                <Text className="text-grove-primary font-semibold">👍 Approve</Text>
              )}
            </Pressable>
          </View>
        ) : (
          <View className="bg-grove-card rounded-grove p-4 border border-grove-border items-center">
            <Text className="text-grove-textSecondary">
              You voted: {verification.myVote.vote === 'APPROVE' ? '👍 Approved' : '👎 Rejected'}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
