use anchor_lang::prelude::*;

pub mod errors;
pub mod instructions;
pub mod state;

use instructions::*;

declare_id!("ECFbhyDcNcPV2UnkpNGeR3UXJMK7RCGeWHv5MzBk5P5f");

/// Grove: On-chain habit commitment staking for Solana Mobile Seeker
/// Users stake SOL or USDC against personal goals. An accountability pod
/// verifies daily proof. Miss = slash. Complete = stake back + $SKR rewards.
#[program]
pub mod grove {
    use super::*;

    /// Create a new commitment with an escrow stake.
    pub fn create_commitment(
        ctx: Context<CreateCommitment>,
        params: CreateCommitmentParams,
    ) -> Result<()> {
        instructions::create_commitment::handler(ctx, params)
    }

    /// Submit a daily check-in with proof.
    pub fn check_in(ctx: Context<CheckIn>, check_in_number: u32) -> Result<()> {
        instructions::check_in::handler(ctx, check_in_number)
    }

    /// Vote to approve or reject a check-in.
    pub fn verify_check_in(ctx: Context<VerifyCheckIn>, approve: bool) -> Result<()> {
        instructions::verify_check_in::handler(ctx, approve)
    }

    /// Claim stake + trigger $SKR reward on full completion.
    pub fn claim_completion(ctx: Context<ClaimCompletion>) -> Result<()> {
        instructions::claim_completion::handler(ctx)
    }

    /// Slash stake for a missed check-in.
    pub fn slash_member(ctx: Context<SlashMember>) -> Result<()> {
        instructions::slash_member::handler(ctx)
    }

    /// Void an unstarted commitment and return stake.
    pub fn void_commitment(ctx: Context<VoidCommitment>) -> Result<()> {
        instructions::void_commitment::handler(ctx)
    }
}
