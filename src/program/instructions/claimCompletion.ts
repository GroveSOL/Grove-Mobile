/**
 * Build the claimCompletion instruction for the Grove on-chain program.
 * Returns the user's stake and triggers $SKR reward transfer from GROVE reward pool.
 */
import { PublicKey, Transaction, TransactionInstruction } from '@solana/web3.js';
import { heliusConnection } from '../../services/helius';
import { GROVE_PROGRAM_ID } from '../../constants/solana';

export interface ClaimCompletionParams {
  creator: PublicKey;
  commitmentAddress: PublicKey;
  stakeVault: PublicKey;
  stakeMint: PublicKey;
  creatorTokenAccount: PublicKey;
}

/**
 * Build a Transaction containing the claimCompletion instruction.
 * This returns the full stake to the creator.
 * $SKR reward transfer is handled separately by the GROVE Edge Function.
 * @param params - Claim parameters
 */
export async function buildClaimCompletionTransaction(
  params: ClaimCompletionParams,
): Promise<Transaction> {
  const discriminator = Buffer.from([0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);

  const instruction = new TransactionInstruction({
    programId: GROVE_PROGRAM_ID,
    keys: [
      { pubkey: params.creator, isSigner: true, isWritable: true },
      { pubkey: params.commitmentAddress, isSigner: false, isWritable: true },
      { pubkey: params.stakeVault, isSigner: false, isWritable: true },
      { pubkey: params.stakeMint, isSigner: false, isWritable: false },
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
