/**
 * Build the checkIn instruction for the Grove on-chain program.
 */
import { PublicKey, Transaction, TransactionInstruction } from '@solana/web3.js';
import { heliusConnection } from '../../services/helius';
import { GROVE_PROGRAM_ID, CHECK_IN_RECORD_SEED } from '../../constants/solana';

export interface CheckInParams {
  creator: PublicKey;
  commitmentAddress: PublicKey;
  checkInNumber: number;
  proofUri: string;
}

/**
 * Derive the CheckInRecord PDA.
 * @param commitment - Commitment PDA address
 * @param checkInNumber - Sequential check-in number
 */
export async function deriveCheckInRecordPDA(
  commitment: PublicKey,
  checkInNumber: number,
): Promise<[PublicKey, number]> {
  return PublicKey.findProgramAddress(
    [
      Buffer.from(CHECK_IN_RECORD_SEED),
      commitment.toBuffer(),
      Buffer.from(new Uint32Array([checkInNumber]).buffer),
    ],
    GROVE_PROGRAM_ID,
  );
}

/**
 * Build a Transaction containing the checkIn instruction.
 * @param params - Check-in parameters
 */
export async function buildCheckInTransaction(params: CheckInParams): Promise<Transaction> {
  const [checkInRecordPDA] = await deriveCheckInRecordPDA(
    params.commitmentAddress,
    params.checkInNumber,
  );

  const discriminator = Buffer.from([0x02, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);

  const instruction = new TransactionInstruction({
    programId: GROVE_PROGRAM_ID,
    keys: [
      { pubkey: params.creator, isSigner: true, isWritable: true },
      { pubkey: params.commitmentAddress, isSigner: false, isWritable: true },
      { pubkey: checkInRecordPDA, isSigner: false, isWritable: true },
    ],
    data: discriminator,
  });

  const tx = new Transaction().add(instruction);
  const { blockhash } = await heliusConnection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.feePayer = params.creator;

  return tx;
}
