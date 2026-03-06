/**
 * Pod (accountability group) data types for GROVE.
 */

import type { CheckInRecord, Commitment, VerificationVote } from './commitment.types';

/** A member within an accountability pod */
export interface PodMember {
  id: string;
  commitmentId: string;
  /** Member's wallet public key (base58) */
  memberWallet: string;
  displayName: string | null;
  avatarUri: string | null;
  role: 'CREATOR' | 'ACCOUNTABILITY_PARTNER';
  /** ISO timestamp when the invite was accepted, null if pending */
  inviteAcceptedAt: string | null;
  /** Trust score 0–100 based on verification accuracy */
  trustScore: number;
  totalVerifications: number;
  correctVerifications: number;
  joinedAt: string;
}

/** A pending check-in verification task for a pod member */
export interface PendingVerification {
  checkInRecord: CheckInRecord;
  commitment: Commitment;
  submittedBy: {
    wallet: string;
    displayName: string;
    avatarUri: string | null;
  };
  /** The current user's existing vote, null if not yet voted */
  myVote: VerificationVote | null;
  /** ISO timestamp of the voting deadline */
  votingDeadline: string;
  approvalsNeeded: number;
  approvalsReceived: number;
  rejectionsReceived: number;
  /** True if less than 1 hour until deadline */
  isUrgent: boolean;
}

/** Invite to join a commitment pod */
export interface PodInvite {
  id: string;
  commitmentId: string;
  commitment: Commitment;
  invitedBy: {
    wallet: string;
    displayName: string | null;
    avatarUri: string | null;
  };
  invitedWallet: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
  expiresAt: string;
  createdAt: string;
}

/** Aggregated statistics for a pod */
export interface PodStats {
  commitmentId: string;
  totalMembers: number;
  activeMembers: number;
  totalCheckInsVerified: number;
  averageTrustScore: number;
  totalSkrEarnedByPod: bigint;
}

/** Trust score breakdown for a single pod member */
export interface TrustScoreBreakdown {
  memberWallet: string;
  currentScore: number;
  totalVotes: number;
  correctVotes: number;
  missedVotes: number;
  averageResponseTimeMs: number;
  recentAccuracy: number;
}
