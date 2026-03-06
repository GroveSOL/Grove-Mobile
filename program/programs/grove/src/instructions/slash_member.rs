use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};
use crate::state::Commitment;
use crate::errors::GroveError;

#[derive(Accounts)]
pub struct SlashMember<'info> {
    pub authority: Signer<'info>,

    #[account(
        mut,
        constraint = commitment.status == 1 @ GroveError::CommitmentNotActive,
    )]
    pub commitment: Account<'info, Commitment>,

    #[account(
        mut,
        seeds = [b"vault", commitment.key().as_ref()],
        bump,
    )]
    pub stake_vault: Account<'info, TokenAccount>,

    /// Destination account (pod member ATAs, charity, or burn address)
    #[account(mut)]
    pub destination: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

/// Execute a slash for a missed check-in
pub fn handler(ctx: Context<SlashMember>) -> Result<()> {
    let commitment = &ctx.accounts.commitment;
    let current_stake = ctx.accounts.stake_vault.amount;

    let slash_amount = (current_stake as u128)
        .checked_mul(commitment.slash_percent as u128)
        .and_then(|n| n.checked_div(100))
        .and_then(|n| u64::try_from(n).ok())
        .ok_or(GroveError::ArithmeticOverflow)?;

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
                to: ctx.accounts.destination.to_account_info(),
                authority: ctx.accounts.commitment.to_account_info(),
            },
            signer_seeds,
        ),
        slash_amount,
    )?;

    Ok(())
}
