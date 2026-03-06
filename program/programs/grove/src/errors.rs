use anchor_lang::prelude::*;

/// Grove program error codes
#[error_code]
pub enum GroveError {
    #[msg("Pod does not have enough members to start")]
    NotEnoughPodMembers,
    #[msg("Pod is already full")]
    PodFull,
    #[msg("Already checked in for this period")]
    AlreadyCheckedIn,
    #[msg("Check-in deadline has passed")]
    CheckInDeadlinePassed,
    #[msg("Commitment is not active")]
    CommitmentNotActive,
    #[msg("Not a pod member of this commitment")]
    NotPodMember,
    #[msg("Already voted on this check-in")]
    AlreadyVoted,
    #[msg("Voting deadline has passed")]
    VotingDeadlinePassed,
    #[msg("Insufficient stake amount")]
    InsufficientStake,
    #[msg("Commitment is not completed")]
    CommitmentNotCompleted,
    #[msg("Unauthorized: only the creator can perform this action")]
    UnauthorizedCreator,
    #[msg("Title exceeds maximum length of 80 characters")]
    TitleTooLong,
    #[msg("Invalid slash percentage")]
    InvalidSlashPercent,
    #[msg("Invalid pod size")]
    InvalidPodSize,
    #[msg("Invalid duration")]
    InvalidDuration,
    #[msg("Arithmetic overflow")]
    ArithmeticOverflow,
}
