/**
 * Grove Anchor program IDL types.
 * These mirror the on-chain Anchor program's account and instruction definitions.
 */

/** Commitment account state on-chain */
export interface CommitmentAccount {
  creator: Uint8Array; // 32 bytes (PublicKey)
  stakeVault: Uint8Array; // 32 bytes (PublicKey)
  stakeMint: Uint8Array; // 32 bytes (PublicKey, either SOL mint or USDC mint)
  stakeAmount: bigint; // u64
  slashPercent: number; // u8
  slashDestination: number; // u8 (0=pod_split, 1=charity, 2=burn)
  charityAddress: Uint8Array | null; // 32 bytes optional
  podSize: number; // u8
  requiredApprovals: number; // u8
  durationDays: number; // u16
  startTimestamp: bigint; // i64
  endTimestamp: bigint; // i64
  checkInDeadlineHour: number; // u8
  totalCheckInsRequired: number; // u32
  completedCheckIns: number; // u32
  missedCheckIns: number; // u32
  status: number; // u8 (0=pending_pod, 1=active, 2=completed, 3=failed, 4=voided, 5=slashed)
  bump: number; // u8
}

/** Check-in record account state on-chain */
export interface CheckInRecordAccount {
  commitment: Uint8Array; // 32 bytes (PublicKey)
  creator: Uint8Array; // 32 bytes (PublicKey)
  checkInNumber: number; // u32
  scheduledTimestamp: bigint; // i64
  submittedTimestamp: bigint | null; // i64 option
  status: number; // u8 (0=pending, 1=submitted, 2=approved, 3=rejected, 4=missed)
  approvalsReceived: number; // u8
  rejectionsReceived: number; // u8
  bump: number; // u8
}

/** Pod member account state on-chain */
export interface PodMemberAccount {
  commitment: Uint8Array; // 32 bytes (PublicKey)
  member: Uint8Array; // 32 bytes (PublicKey)
  role: number; // u8 (0=creator, 1=accountability_partner)
  joinedTimestamp: bigint; // i64
  totalVerifications: number; // u32
  bump: number; // u8
}

/** Grove program error codes */
export const GROVE_ERROR_CODES = {
  NotEnoughPodMembers: 6000,
  PodFull: 6001,
  AlreadyCheckedIn: 6002,
  CheckInDeadlinePassed: 6003,
  CommitmentNotActive: 6004,
  NotPodMember: 6005,
  AlreadyVoted: 6006,
  VotingDeadlinePassed: 6007,
  InsufficientStake: 6008,
  CommitmentNotCompleted: 6009,
  UnauthorizedCreator: 6010,
} as const;
