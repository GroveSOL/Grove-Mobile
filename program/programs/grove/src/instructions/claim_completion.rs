use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};
use crate::state::Commitment;
use crate::errors::GroveError;

#[derive(Accounts)]
pub struct ClaimCompletion<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        mut,
        constraint = commitment.creator == creator.key() @ GroveError::UnauthorizedCreator,
        constraint = commitment.status == 2 @ GroveError::CommitmentNotCompleted,
    )]
    pub commitment: Account<'info, Commitment>,

    #[account(
        mut,
        seeds = [b"vault", commitment.key().as_ref()],
        bump,
    )]
    pub stake_vault: Account<'info, TokenAccount>,

    #[account(mut)]
    pub creator_token_account: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

/// Handle completion claim — return full stake to creator.
/// $SKR reward is distributed by GROVE's off-chain Edge Function.
pub fn handler(ctx: Context<ClaimCompletion>) -> Result<()> {
    let commitment = &ctx.accounts.commitment;
    let amount = ctx.accounts.stake_vault.amount;

    let seeds = &[
        b"vault",
        commitment.to_account_info().key.as_ref(),
        &[ctx.bumps.stake_vault],
    ];
    let signer_seeds = &[&seeds[..]];

    token::transfer(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            Transfer {
                from: ctx.accounts.stake_vault.to_account_info(),
                to: ctx.accounts.creator_token_account.to_account_info(),
                authority: ctx.accounts.commitment.to_account_info(),
            },
            signer_seeds,
        ),
        amount,
    )?;

    Ok(())
}
