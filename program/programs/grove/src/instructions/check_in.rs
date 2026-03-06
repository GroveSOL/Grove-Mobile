use anchor_lang::prelude::*;
use crate::state::{Commitment, CheckInRecord};
use crate::errors::GroveError;

#[derive(Accounts)]
#[instruction(check_in_number: u32)]
pub struct CheckIn<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        mut,
        seeds = [b"commitment", commitment.creator.as_ref(), &[0u8; 4]],
        bump = commitment.bump,
        constraint = commitment.creator == creator.key() @ GroveError::UnauthorizedCreator,
        constraint = commitment.status == 1 @ GroveError::CommitmentNotActive,
    )]
    pub commitment: Account<'info, Commitment>,

    #[account(
        init,
        payer = creator,
        space = CheckInRecord::SPACE,
        seeds = [
            b"check_in_record",
            commitment.key().as_ref(),
            &check_in_number.to_le_bytes(),
        ],
        bump,
    )]
    pub check_in_record: Account<'info, CheckInRecord>,

    pub system_program: Program<'info, System>,
}

/// Handle check-in submission
pub fn handler(ctx: Context<CheckIn>, check_in_number: u32) -> Result<()> {
    let clock = Clock::get()?;
    let check_in_record = &mut ctx.accounts.check_in_record;

    check_in_record.commitment = ctx.accounts.commitment.key();
    check_in_record.creator = ctx.accounts.creator.key();
    check_in_record.check_in_number = check_in_number;
    check_in_record.scheduled_timestamp = clock.unix_timestamp;
    check_in_record.submitted_timestamp = Some(clock.unix_timestamp);
    check_in_record.status = 1; // Submitted
    check_in_record.approvals_received = 0;
    check_in_record.rejections_received = 0;
    check_in_record.bump = ctx.bumps.check_in_record;

    Ok(())
}
