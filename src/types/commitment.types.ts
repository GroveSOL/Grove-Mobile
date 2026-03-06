/**
 * Core commitment data types for GROVE.
 * All token amounts are bigint throughout (no floating point).
 */

/** Commitment category options for GROVE goals */
export enum CommitmentCategory {
  FITNESS = 'FITNESS',
  MINDFULNESS = 'MINDFULNESS',
  LEARNING = 'LEARNING',
  NUTRITION = 'NUTRITION',
  CRAFT = 'CRAFT',
  SOBRIETY = 'SOBRIETY',
  FINANCE = 'FINANCE',
  CUSTOM = 'CUSTOM',
}

/** How often the user must check in */
export enum CommitmentFrequency {
  DAILY = 'DAILY',
  THREE_PER_WEEK = 'THREE_PER_WEEK',
  WEEKLY = 'WEEKLY',
}

/** Lifecycle state of a commitment */
export enum CommitmentStatus {
  PENDING_POD = 'PENDING_POD',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  VOIDED = 'VOIDED',
  SLASHED = 'SLASHED',
}

/** Token used for staking */
export enum StakeToken {
  SOL = 'SOL',
  USDC = 'USDC',
}

/** Where slashed funds are sent */
export enum SlashDestination {
  POD_SPLIT = 'POD_SPLIT',
  CHARITY = 'CHARITY',
  BURN = 'BURN',
}

/** Status of an individual check-in record */
export enum CheckInStatus {
  PENDING = 'PENDING',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  MISSED = 'MISSED',
}

/** Valid commitment duration options in days */
export type CommitmentDurationDays = 7 | 14 | 21 | 30 | 60 | 90;

/** Valid pod sizes */
export type PodSize = 3 | 4 | 5;

/** Valid slash percentage per missed check-in */
export type SlashPercent = 5 | 10 | 20 | 50 | 100;

/** A GROVE on-chain commitment with all associated metadata */
export interface Commitment {
  /** UUID primary key in Supabase */
  id: string;
  /** Base58 Commitment PDA address on Solana */
  onChainAddress: string;
  /** Creator's wallet public key (base58) */
  creator: string;
  /** Commitment title, max 80 characters */
  title: string;
  /** Commitment description, max 300 characters */
  description: string;
  category: CommitmentCategory;
  frequency: CommitmentFrequency;
  /** Duration in days: 7 | 14 | 21 | 30 | 60 | 90 */
  durationDays: CommitmentDurationDays;
  /** ISO date string for start */
  startDate: string;
  /** ISO date string for end */
  endDate: string;
  /** UTC hour (0–23) when daily check-in deadline falls */
  checkInDeadlineHour: number;
  /** Staked SOL amount in lamports (0n if not staking SOL) */
  stakeSol: bigint;
  /** Staked USDC amount in 6-decimal units (0n if not staking USDC) */
  stakeUsdc: bigint;
  /** USD equivalent of total stake — display only, never used for math */
  totalStakeUsdEquivalent: number;
  slashDestination: SlashDestination;
  /** Base58 address of charity, null if slashDestination !== CHARITY */
  charityAddress: string | null;
  /** Percentage of stake slashed per missed check-in */
  slashPercentPerMiss: SlashPercent;
  /** Number of accountability partners in this pod (3 | 4 | 5) */
  podSize: PodSize;
  /** Minimum approvals needed: Math.ceil(podSize / 2) */
  requiredApprovals: number;
  status: CommitmentStatus;
  totalCheckInsRequired: number;
  completedCheckIns: number;
  missedCheckIns: number;
  currentStreak: number;
  longestStreak: number;
  /**
   * $SKR reward per completed check-in, in 9-decimal units.
   * Sourced from GROVE reward pool config — not minted by GROVE.
   */
  skrRewardPerCheckin: bigint;
  /** Total claimable $SKR on full completion (9-decimal units) */
  pendingSkrReward: bigint;
  /** Human-readable description of what counts as valid proof */
  proofRequirements: string;
  /** ISO timestamp of creation */
  createdAt: string;
}

/** On-chain check-in submission record */
export interface CheckInRecord {
  /** UUID primary key */
  id: string;
  /** Base58 CheckInRecord PDA address on Solana */
  onChainAddress: string;
  commitmentId: string;
  /** Base58 address of the parent commitment PDA */
  commitmentAddress: string;
  /** Creator's wallet public key (base58) */
  creator: string;
  /** Sequential check-in number (1-indexed) */
  checkInNumber: number;
  /** ISO date string for the scheduled check-in date */
  scheduledDate: string;
  /** ISO timestamp when proof was submitted, null if not yet submitted */
  submittedAt: string | null;
  /** Supabase Storage URL for the proof media, null if not submitted */
  proofMediaUri: string | null;
  proofMediaType: 'photo' | 'video' | null;
  /** Optional text note accompanying the proof */
  proofNote: string | null;
  status: CheckInStatus;
  approvalsReceived: number;
  rejectionsReceived: number;
  /** ISO timestamp of the verification deadline */
  verificationDeadline: string;
  /** Solana transaction signature, null if not yet confirmed */
  txSignature: string | null;
}

/** A pod member's vote on a check-in */
export interface VerificationVote {
  id: string;
  checkInRecordId: string;
  /** Voter's wallet public key (base58) */
  voter: string;
  vote: 'APPROVE' | 'REJECT';
  rejectionReason: string | null;
  txSignature: string;
  votedAt: string;
}

/** An on-chain slash event record */
export interface SlashEvent {
  id: string;
  commitmentId: string;
  checkInRecordId: string;
  /** Slashed wallet public key (base58) */
  slashedWallet: string;
  /** SOL amount slashed in lamports */
  slashAmountSol: bigint;
  /** USDC amount slashed in 6-decimal units */
  slashAmountUsdc: bigint;
  destinationType: SlashDestination;
  /** Base58 address of the destination (charity, pod wallet, burn address) */
  destinationAddress: string;
  txSignature: string;
  occurredAt: string;
}

/** Aggregated P&L view for a commitment */
export interface CommitmentPnL {
  commitmentId: string;
  initialStakeSol: bigint;
  initialStakeUsdc: bigint;
  totalSlashedSol: bigint;
  totalSlashedUsdc: bigint;
  expectedReturnSol: bigint;
  expectedReturnUsdc: bigint;
  totalSkrEarned: bigint;
  completionRate: number;
}
