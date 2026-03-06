/**
 * Build the createCommitment instruction for the Grove on-chain program.
 */
import {
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from '@solana/web3.js';
import { heliusConnection } from '../../services/helius';
import { GROVE_PROGRAM_ID, COMMITMENT_SEED } from '../../constants/solana';
import type { CommitmentDurationDays, PodSize, SlashPercent, SlashDestination } from '../../types/commitment.types';

export interface CreateCommitmentParams {
  creator: PublicKey;
  stakeAmount: bigint;
  stakeMint: PublicKey;
  slashPercent: SlashPercent;
  slashDestination: SlashDestination;
  charityAddress: PublicKey | null;
  podSize: PodSize;
  durationDays: CommitmentDurationDays;
  checkInDeadlineHour: number;
  totalCheckInsRequired: number;
}

/**
 * Derive the Commitment PDA for a creator and nonce.
 * @param creator - Creator's wallet public key
 * @param nonce - Unique nonce (timestamp or counter)
 */
export async function deriveCommitmentPDA(
  creator: PublicKey,
  nonce: number,
): Promise<[PublicKey, number]> {
  return PublicKey.findProgramAddress(
    [
      Buffer.from(COMMITMENT_SEED),
      creator.toBuffer(),
      Buffer.from(new Uint32Array([nonce]).buffer),
    ],
    GROVE_PROGRAM_ID,
  );
}

/**
 * Build a Transaction containing the createCommitment instruction.
 * @param params - Commitment creation parameters
 */
export async function buildCreateCommitmentTransaction(
  params: CreateCommitmentParams,
): Promise<Transaction> {
  const nonce = Math.floor(Date.now() / 1000);
  const [commitmentPDA] = await deriveCommitmentPDA(params.creator, nonce);

  // Instruction discriminator (Anchor-generated, placeholder — update after Anchor build)
  const discriminator = Buffer.from([0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);

  const data = Buffer.concat([
    discriminator,
    // Encode instruction args (placeholder — replace with Anchor IDL encoding)
    Buffer.from(params.stakeAmount.toString().padStart(16, '0'), 'hex'),
  ]);

  const instruction = new TransactionInstruction({
    programId: GROVE_PROGRAM_ID,
    keys: [
      { pubkey: params.creator, isSigner: true, isWritable: true },
      { pubkey: commitmentPDA, isSigner: false, isWritable: true },
      { pubkey: params.stakeMint, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });

  const tx = new Transaction().add(instruction);
  const { blockhash } = await heliusConnection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.feePayer = params.creator;

  return tx;
}
