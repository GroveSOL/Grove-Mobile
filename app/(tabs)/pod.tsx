/**
 * Pod tab — verify friends' check-ins and track trust score.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  SafeAreaView,
  Pressable,
  Image,
} from 'react-native';
import { usePendingVerifications } from '../../src/hooks/pod/usePendingVerifications';
import { useTrustScore } from '../../src/hooks/pod/useTrustScore';
import { useWalletStore } from '../../src/stores/wallet.store';
import { VerifySheet } from '../../src/components/pod/VerifySheet';
import { formatCountdown, formatRelativeTime } from '../../src/utils/time';
import type { PendingVerification } from '../../src/types/pod.types';

/** POD: verify friends' check-ins */
export default function PodTab(): React.JSX.Element {
  const walletAddress = useWalletStore((s) => s.walletAddress);
  const { verifications, urgentCount, isLoading, refetch } = usePendingVerifications();
  const { trustScore, verifiedToday, pendingCount } = useTrustScore(walletAddress ?? '');

  const [selectedVerification, setSelectedVerification] = useState<PendingVerification | null>(null);

  const renderItem = ({ item }: { item: PendingVerification }) => (
    <Pressable
      className={`bg-grove-card rounded-grove p-4 mb-3 border ${
        item.isUrgent ? 'border-grove-danger/50' : 'border-grove-border'
      } active:opacity-80`}
      onPress={() => setSelectedVerification(item)}
      accessibilityRole="button"
      accessibilityLabel={`Verify ${item.submittedBy.displayName}'s check-in`}
    >
      {item.isUrgent && (
        <View className="bg-grove-danger/20 rounded-grove-sm px-2 py-0.5 self-start mb-2">
          <Text className="text-grove-danger text-xs font-semibold">⚡ Urgent</Text>
        </View>
      )}

      <View className="flex-row items-start gap-3 mb-2">
        {/* Avatar + proof thumbnail */}
        <View className="relative">
          {item.submittedBy.avatarUri ? (
            <Image
              source={{ uri: item.submittedBy.avatarUri }}
              className="w-10 h-10 rounded-full"
              accessibilityLabel={`${item.submittedBy.displayName} avatar`}
            />
          ) : (
            <View className="w-10 h-10 rounded-full bg-grove-border items-center justify-center">
              <Text className="text-grove-textMuted text-sm">
                {item.submittedBy.displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          {/* Proof thumbnail badge */}
          {item.checkInRecord.proofMediaUri && (
            <View className="absolute -bottom-1 -right-1 bg-grove-primary rounded-full w-5 h-5 items-center justify-center border border-grove-bg">
              <Text className="text-white text-xs">
                {item.checkInRecord.proofMediaType === 'video' ? '▶' : '📷'}
              </Text>
            </View>
          )}
        </View>

        <View className="flex-1">
          <Text className="text-grove-text font-semibold" numberOfLines={1}>
            {item.commitment.title}
          </Text>
          <Text className="text-grove-textSecondary text-sm mt-0.5">
            by {item.submittedBy.displayName}
          </Text>
          {item.checkInRecord.submittedAt && (
            <Text className="text-grove-textMuted text-xs mt-0.5">
              Submitted {formatRelativeTime(item.checkInRecord.submittedAt)}
            </Text>
          )}
        </View>

        {/* Deadline */}
        <View className="items-end">
          <Text className="text-grove-textMuted text-xs">Deadline</Text>
          <Text
            className={`text-sm font-medium ${
              item.isUrgent ? 'text-grove-danger' : 'text-grove-text'
            }`}
          >
            {formatCountdown(item.votingDeadline)}
          </Text>
        </View>
      </View>

      {/* Proof thumbnail (if photo) */}
      {item.checkInRecord.proofMediaUri && item.checkInRecord.proofMediaType === 'photo' && (
        <Image
          source={{ uri: item.checkInRecord.proofMediaUri }}
          className="w-full rounded-grove-sm mb-2"
          style={{ height: 100 }}
          resizeMode="cover"
          accessibilityLabel="Proof thumbnail"
        />
      )}

      <View className="flex-row justify-between">
        <Text className="text-grove-textMuted text-xs">
          {item.approvalsReceived}/{item.approvalsNeeded} approvals
        </Text>
        {item.myVote ? (
          <Text className="text-grove-textSecondary text-xs">
            ✓ Voted {item.myVote.vote === 'APPROVE' ? '👍' : '👎'}
          </Text>
        ) : (
          <Text className="text-grove-primary text-xs font-medium">Tap to verify →</Text>
        )}
      </View>
    </Pressable>
  );

  const renderEmpty = () => (
    <View className="flex-1 items-center justify-center py-20">
      <Text className="text-5xl mb-4">🌿</Text>
      <Text className="text-grove-text font-semibold text-xl mb-2">All caught up!</Text>
      <Text className="text-grove-textSecondary text-center px-8">
        No pending check-ins to verify. Your pod will notify you when someone needs approval.
      </Text>
    </View>
  );

  const renderHeader = () => (
    <View className="mb-4">
      {/* Trust score card */}
      <View className="bg-grove-card rounded-grove p-4 border border-grove-border">
        <Text className="text-grove-textMuted text-xs font-semibold mb-2">YOUR VERIFICATION STATS</Text>
        <View className="flex-row justify-between">
          <View className="items-center">
            <Text className="text-grove-text text-xl font-bold">{trustScore ?? '—'}</Text>
            <Text className="text-grove-textMuted text-xs">Trust Score</Text>
          </View>
          <View className="items-center">
            <Text className="text-grove-text text-xl font-bold">{verifiedToday}</Text>
            <Text className="text-grove-textMuted text-xs">Verified today</Text>
          </View>
          <View className="items-center">
            <Text className="text-grove-text text-xl font-bold">{pendingCount}</Text>
            <Text className="text-grove-textMuted text-xs">Pending</Text>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-grove-bg">
      <View className="flex-row items-center justify-between px-6 pt-4 pb-3">
        <View>
          <Text className="text-grove-text text-2xl font-bold">Pod</Text>
          {urgentCount > 0 ? (
            <Text className="text-grove-danger text-sm">
              {urgentCount} urgent verification{urgentCount !== 1 ? 's' : ''}
            </Text>
          ) : (
            <Text className="text-grove-textSecondary text-sm">
              {verifications.length} pending
            </Text>
          )}
        </View>
        {verifications.length > 0 && (
          <View className="bg-grove-primary rounded-full w-7 h-7 items-center justify-center">
            <Text className="text-white text-xs font-bold">{verifications.length}</Text>
          </View>
        )}
      </View>

      <FlatList
        data={verifications}
        renderItem={renderItem}
        keyExtractor={(item) => item.checkInRecord.id}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32 }}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refetch}
            tintColor="#22C55E"
          />
        }
        showsVerticalScrollIndicator={false}
      />

      {/* VerifySheet */}
      {selectedVerification && (
        <VerifySheet
          verification={selectedVerification}
          visible={!!selectedVerification}
          onClose={() => setSelectedVerification(null)}
        />
      )}
    </SafeAreaView>
  );
}
