/**
 * Build the slashMember instruction for the Grove on-chain program.
 */
import { PublicKey, Transaction, TransactionInstruction } from '@solana/web3.js';
import { heliusConnection } from '../../services/helius';
import { GROVE_PROGRAM_ID } from '../../constants/solana';

export interface SlashMemberParams {
  authority: PublicKey;
  commitmentAddress: PublicKey;
  checkInRecordAddress: PublicKey;
  stakeVault: PublicKey;
  destinationAddress: PublicKey;
}

/**
 * Build a Transaction containing the slashMember instruction.
 * @param params - Slash parameters
 */
export async function buildSlashMemberTransaction(
  params: SlashMemberParams,
): Promise<Transaction> {
  const discriminator = Buffer.from([0x05, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);

  const instruction = new TransactionInstruction({
    programId: GROVE_PROGRAM_ID,
    keys: [
      { pubkey: params.authority, isSigner: true, isWritable: true },
      { pubkey: params.commitmentAddress, isSigner: false, isWritable: true },
      { pubkey: params.checkInRecordAddress, isSigner: false, isWritable: true },
      { pubkey: params.stakeVault, isSigner: false, isWritable: true },
      { pubkey: params.destinationAddress, isSigner: false, isWritable: true },
    ],
    data: discriminator,
  });

  const tx = new Transaction().add(instruction);
  const { blockhash } = await heliusConnection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.feePayer = params.authority;

  return tx;
}
