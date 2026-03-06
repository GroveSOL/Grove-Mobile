use anchor_lang::prelude::*;
use anchor_spl::token::{Token, TokenAccount, Mint};
use crate::state::Commitment;
use crate::errors::GroveError;

/// Parameters for creating a new commitment
#[derive(AnchorSerialize, AnchorDeserialize)]
pub struct CreateCommitmentParams {
    pub stake_amount: u64,
    pub slash_percent: u8,
    pub slash_destination: u8,
    pub charity_address: Option<Pubkey>,
    pub pod_size: u8,
    pub duration_days: u16,
    pub check_in_deadline_hour: u8,
    pub total_check_ins_required: u32,
    pub nonce: u32,
}

#[derive(Accounts)]
#[instruction(params: CreateCommitmentParams)]
pub struct CreateCommitment<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        init,
        payer = creator,
        space = Commitment::SPACE,
        seeds = [
            b"commitment",
            creator.key().as_ref(),
            &params.nonce.to_le_bytes(),
        ],
        bump,
    )]
    pub commitment: Box<Account<'info, Commitment>>,

    pub stake_mint: Box<Account<'info, Mint>>,

    #[account(
        init,
        payer = creator,
        token::mint = stake_mint,
        token::authority = commitment,
        seeds = [b"vault", commitment.key().as_ref()],
        bump,
    )]
    pub stake_vault: Box<Account<'info, TokenAccount>>,

    #[account(mut)]
    pub creator_token_account: Box<Account<'info, TokenAccount>>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,

}

/// Handle commitment creation
pub fn handler(ctx: Context<CreateCommitment>, params: CreateCommitmentParams) -> Result<()> {
    require!(params.stake_amount > 0, GroveError::InsufficientStake);
    require!(
        params.slash_percent == 5
            || params.slash_percent == 10
            || params.slash_percent == 20
            || params.slash_percent == 50
            || params.slash_percent == 100,
        GroveError::InvalidSlashPercent
    );
    require!(
        params.pod_size >= 3 && params.pod_size <= 5,
        GroveError::InvalidPodSize
    );

    let commitment = &mut ctx.accounts.commitment;
    let clock = Clock::get()?;

    let duration_seconds: i64 = (params.duration_days as i64) * 24 * 60 * 60;
    commitment.creator = ctx.accounts.creator.key();
    commitment.stake_vault = ctx.accounts.stake_vault.key();
    commitment.stake_mint = ctx.accounts.stake_mint.key();
    commitment.stake_amount = params.stake_amount;
    commitment.slash_percent = params.slash_percent;
    commitment.slash_destination = params.slash_destination;
    commitment.charity_address = params.charity_address;
    commitment.pod_size = params.pod_size;
    commitment.required_approvals = (params.pod_size + 1) / 2;
    commitment.duration_days = params.duration_days;
    commitment.start_timestamp = clock.unix_timestamp;
    commitment.end_timestamp = clock
        .unix_timestamp
        .checked_add(duration_seconds)
        .ok_or(GroveError::ArithmeticOverflow)?;
    commitment.check_in_deadline_hour = params.check_in_deadline_hour;
    commitment.total_check_ins_required = params.total_check_ins_required;
    commitment.completed_check_ins = 0;
    commitment.missed_check_ins = 0;
    commitment.status = 0; // PendingPod
    commitment.bump = ctx.bumps.commitment;

    Ok(())
}
