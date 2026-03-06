use anchor_lang::prelude::*;

/// On-chain CheckInRecord account
#[account]
pub struct CheckInRecord {
    /// Parent commitment PDA
    pub commitment: Pubkey,
    /// Creator wallet
    pub creator: Pubkey,
    /// Sequential check-in number (1-indexed)
    pub check_in_number: u32,
    /// Unix timestamp of the scheduled check-in
    pub scheduled_timestamp: i64,
    /// Unix timestamp when proof was submitted, None if not yet submitted
    pub submitted_timestamp: Option<i64>,
    /// Check-in status (0=pending, 1=submitted, 2=approved, 3=rejected, 4=missed)
    pub status: u8,
    /// Number of approvals received
    pub approvals_received: u8,
    /// Number of rejections received
    pub rejections_received: u8,
    /// PDA bump
    pub bump: u8,
}

impl CheckInRecord {
    pub const SPACE: usize = 8  // discriminator
        + 32  // commitment
        + 32  // creator
        + 4   // check_in_number
        + 8   // scheduled_timestamp
        + 9   // submitted_timestamp (Option<i64>)
        + 1   // status
        + 1   // approvals_received
        + 1   // rejections_received
        + 1;  // bump
}
