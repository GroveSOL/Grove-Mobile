/**
 * Build the verifyCheckIn instruction for the Grove on-chain program.
 */
import { PublicKey, Transaction, TransactionInstruction } from '@solana/web3.js';
import { heliusConnection } from '../../services/helius';
import { GROVE_PROGRAM_ID } from '../../constants/solana';

export interface VerifyCheckInParams {
  voter: PublicKey;
  commitmentAddress: PublicKey;
  checkInRecordAddress: PublicKey;
  approve: boolean;
}

/**
 * Build a Transaction containing the verifyCheckIn instruction.
 * @param params - Verification parameters
 */
export async function buildVerifyCheckInTransaction(
  params: VerifyCheckInParams,
): Promise<Transaction> {
  const discriminator = Buffer.from([0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
  const voteData = Buffer.from([params.approve ? 1 : 0]);

  const instruction = new TransactionInstruction({
    programId: GROVE_PROGRAM_ID,
    keys: [
      { pubkey: params.voter, isSigner: true, isWritable: true },
      { pubkey: params.commitmentAddress, isSigner: false, isWritable: true },
      { pubkey: params.checkInRecordAddress, isSigner: false, isWritable: true },
    ],
    data: Buffer.concat([discriminator, voteData]),
  });

  const tx = new Transaction().add(instruction);
  const { blockhash } = await heliusConnection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.feePayer = params.voter;

  return tx;
}
