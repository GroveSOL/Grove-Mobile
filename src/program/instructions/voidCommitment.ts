/**
 * Build the voidCommitment instruction for the Grove on-chain program.
 */
import { PublicKey, Transaction, TransactionInstruction } from '@solana/web3.js';
import { heliusConnection } from '../../services/helius';
import { GROVE_PROGRAM_ID } from '../../constants/solana';

export interface VoidCommitmentParams {
  creator: PublicKey;
  commitmentAddress: PublicKey;
  stakeVault: PublicKey;
  creatorTokenAccount: PublicKey;
}

/**
 * Build a Transaction containing the voidCommitment instruction.
 * Voids an unstarted commitment and returns the stake.
 * @param params - Void parameters
 */
export async function buildVoidCommitmentTransaction(
  params: VoidCommitmentParams,
): Promise<Transaction> {
  const discriminator = Buffer.from([0x06, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);

  const instruction = new TransactionInstruction({
    programId: GROVE_PROGRAM_ID,
    keys: [
      { pubkey: params.creator, isSigner: true, isWritable: true },
      { pubkey: params.commitmentAddress, isSigner: false, isWritable: true },
      { pubkey: params.stakeVault, isSigner: false, isWritable: true },
      { pubkey: params.creatorTokenAccount, isSigner: false, isWritable: true },
    ],
    data: discriminator,
  });

  const tx = new Transaction().add(instruction);
  const { blockhash } = await heliusConnection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.feePayer = params.creator;

  return tx;
}
