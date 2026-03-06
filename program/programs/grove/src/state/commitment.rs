use anchor_lang::prelude::*;

/// Commitment status enum
#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq)]
pub enum CommitmentStatus {
    PendingPod,
    Active,
    Completed,
    Failed,
    Voided,
    Slashed,
}

/// Slash destination enum
#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq)]
pub enum SlashDestination {
    PodSplit,
    Charity,
    Burn,
}

/// On-chain Commitment account
#[account]
#[derive(Default)]
pub struct Commitment {
    /// Creator wallet
    pub creator: Pubkey,
    /// Stake vault PDA holding escrowed funds
    pub stake_vault: Pubkey,
    /// Mint of the staked token (SOL or USDC)
    pub stake_mint: Pubkey,
    /// Staked amount in base units
    pub stake_amount: u64,
    /// Slash percentage per missed check-in (5 | 10 | 20 | 50 | 100)
    pub slash_percent: u8,
    /// Where slashed funds go
    pub slash_destination: u8,
    /// Charity address for CHARITY destination
    pub charity_address: Option<Pubkey>,
    /// Number of pod members required
    pub pod_size: u8,
    /// Required approvals for a check-in to count
    pub required_approvals: u8,
    /// Commitment duration in days
    pub duration_days: u16,
    /// Unix timestamp when commitment starts
    pub start_timestamp: i64,
    /// Unix timestamp when commitment ends
    pub end_timestamp: i64,
    /// UTC hour for check-in deadline (0-23)
    pub check_in_deadline_hour: u8,
    /// Total check-ins required for completion
    pub total_check_ins_required: u32,
    /// Completed check-ins count
    pub completed_check_ins: u32,
    /// Missed check-ins count
    pub missed_check_ins: u32,
    /// Current status
    pub status: u8,
    /// PDA bump
    pub bump: u8,
}

impl Commitment {
    pub const SPACE: usize = 8 // discriminator
        + 32  // creator
        + 32  // stake_vault
        + 32  // stake_mint
        + 8   // stake_amount
        + 1   // slash_percent
        + 1   // slash_destination
        + 33  // charity_address (Option<Pubkey>)
        + 1   // pod_size
        + 1   // required_approvals
        + 2   // duration_days
        + 8   // start_timestamp
        + 8   // end_timestamp
        + 1   // check_in_deadline_hour
        + 4   // total_check_ins_required
        + 4   // completed_check_ins
        + 4   // missed_check_ins
        + 1   // status
        + 1;  // bump
}
