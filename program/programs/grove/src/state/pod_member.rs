use anchor_lang::prelude::*;

/// On-chain PodMember account
#[account]
pub struct PodMember {
    /// Parent commitment PDA
    pub commitment: Pubkey,
    /// Pod member wallet
    pub member: Pubkey,
    /// Role: 0=creator, 1=accountability_partner
    pub role: u8,
    /// Unix timestamp when they joined
    pub joined_timestamp: i64,
    /// Total verifications submitted
    pub total_verifications: u32,
    /// PDA bump
    pub bump: u8,
}

impl PodMember {
    pub const SPACE: usize = 8   // discriminator
        + 32  // commitment
        + 32  // member
        + 1   // role
        + 8   // joined_timestamp
        + 4   // total_verifications
        + 1;  // bump
}
