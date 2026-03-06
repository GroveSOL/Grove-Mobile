use anchor_lang::prelude::*;
use crate::state::{Commitment, CheckInRecord};
use crate::errors::GroveError;

#[derive(Accounts)]
pub struct VerifyCheckIn<'info> {
    #[account(mut)]
    pub voter: Signer<'info>,

    #[account(mut)]
    pub commitment: Account<'info, Commitment>,

    #[account(
        mut,
        constraint = check_in_record.commitment == commitment.key(),
        constraint = check_in_record.status == 1 @ GroveError::AlreadyCheckedIn,
    )]
    pub check_in_record: Account<'info, CheckInRecord>,
}

/// Handle verification vote (approve = true, reject = false)
pub fn handler(ctx: Context<VerifyCheckIn>, approve: bool) -> Result<()> {
    let commitment = &ctx.accounts.commitment;
    let check_in_record = &mut ctx.accounts.check_in_record;

    if approve {
        check_in_record.approvals_received = check_in_record
            .approvals_received
            .checked_add(1)
            .ok_or(GroveError::ArithmeticOverflow)?;

        // Check if approval quorum reached
        if check_in_record.approvals_received >= commitment.required_approvals {
            check_in_record.status = 2; // Approved
        }
    } else {
        check_in_record.rejections_received = check_in_record
            .rejections_received
            .checked_add(1)
            .ok_or(GroveError::ArithmeticOverflow)?;

        let rejections_needed = commitment.pod_size - commitment.required_approvals + 1;
        if check_in_record.rejections_received >= rejections_needed {
            check_in_record.status = 3; // Rejected
        }
    }

    Ok(())
}
