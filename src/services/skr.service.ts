/**
 * $SKR token service for GROVE.
 * Handles ATA creation, balance queries, and $SKR transfers from the GROVE reward pool.
 *
 * GROVE transfers $SKR from its pre-funded reward pool wallet to users.
 * No new $SKR is minted — GROVE integrates with the official Seeker token.
 */
import {
  PublicKey,
  Transaction,
  TransactionInstruction,
} from '@solana/web3.js';
import {
  getAssociatedTokenAddress,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  getAccount,
  TOKEN_PROGRAM_ID as SPL_TOKEN_PROGRAM_ID,
} from '@solana/spl-token';
import { heliusConnection } from './helius';
import { SKR_MINT } from '../constants/skr';
import type { SKRBalance } from '../types/skr.types';

/** Jupiter Price API v6 — used to fetch live $SKR/USD price */
const JUPITER_PRICE_URL = `https://price.jup.ag/v6/price?ids=${SKR_MINT.toBase58()}`;

/** Fallback $SKR price if Jupiter is unavailable (TGE price) */
const SKR_FALLBACK_PRICE_USD = 0.011;

/**
 * Fetch the $SKR SPL token balance for a wallet.
 * @param walletAddress - Base58 wallet public key
 * @returns SKRBalance with raw bigint and display string
 */
export async function fetchSKRBalance(walletAddress: string): Promise<SKRBalance> {
  const wallet = new PublicKey(walletAddress);
  const ata = await getAssociatedTokenAddress(SKR_MINT, wallet);

  try {
    const account = await getAccount(heliusConnection, ata, 'confirmed');
    const rawBalance = account.amount;
    return {
      wallet: walletAddress,
      rawBalance,
      displayBalance: formatSKRDisplay(rawBalance),
      usdValue: 0, // Populated by useSKRPrice hook
    };
  } catch {
    // ATA doesn't exist — balance is 0
    return {
      wallet: walletAddress,
      rawBalance: 0n,
      displayBalance: '0.00 SKR',
      usdValue: 0,
    };
  }
}

/**
 * Fetch the raw $SKR balance (bigint) for a PublicKey wallet.
 * Returns 0n if the ATA doesn't exist (no throw).
 * @param wallet - Wallet PublicKey
 */
export async function getSKRBalance(wallet: PublicKey): Promise<bigint> {
  const ata = getAssociatedTokenAddressSync(SKR_MINT, wallet);
  try {
    const account = await getAccount(heliusConnection, ata, 'confirmed');
    return account.amount;
  } catch {
    return 0n;
  }
}

/**
 * Fetch the live $SKR/USD price from Jupiter Price API v6.
 * Falls back to SKR_FALLBACK_PRICE_USD if the API is unavailable.
 */
export async function getSKRPrice(): Promise<number> {
  try {
    const response = await fetch(JUPITER_PRICE_URL);
    if (!response.ok) return SKR_FALLBACK_PRICE_USD;

    const json = (await response.json()) as {
      data: Record<string, { price: number } | undefined>;
    };
    const skrData = json.data[SKR_MINT.toBase58()];
    return skrData?.price ?? SKR_FALLBACK_PRICE_USD;
  } catch {
    return SKR_FALLBACK_PRICE_USD;
  }
}

/**
 * Build a $SKR SPL token transfer instruction from the GROVE reward pool to a user.
 * Creates the recipient's ATA instruction if it doesn't exist yet.
 * @param params.from - GROVE reward pool wallet PublicKey
 * @param params.to - Recipient wallet PublicKey
 * @param params.amount - Amount in 9-decimal base units (bigint)
 * @param params.payer - Fee payer PublicKey (usually the reward pool wallet)
 * @returns Array of TransactionInstructions (may include ATA creation)
 */
export async function buildSKRTransferInstruction(params: {
  from: PublicKey;
  to: PublicKey;
  amount: bigint;
  payer: PublicKey;
}): Promise<TransactionInstruction[]> {
  const { from, to, amount, payer } = params;

  const fromATA = getAssociatedTokenAddressSync(SKR_MINT, from);
  const toATA = getAssociatedTokenAddressSync(SKR_MINT, to);

  const instructions: TransactionInstruction[] = [];

  // Create recipient ATA if it doesn't exist
  try {
    await getAccount(heliusConnection, toATA, 'confirmed');
  } catch {
    instructions.push(
      createAssociatedTokenAccountInstruction(payer, toATA, to, SKR_MINT),
    );
  }

  instructions.push(
    createTransferInstruction(fromATA, toATA, from, amount, [], SPL_TOKEN_PROGRAM_ID),
  );

  return instructions;
}

/**
 * Get or create the Associated Token Account for $SKR for a given wallet.
 * Returns the ATA address and whether it needs to be created.
 * @param walletAddress - Base58 wallet public key
 */
export async function getOrCreateSKRATA(
  walletAddress: string,
): Promise<{ ataAddress: PublicKey; needsCreate: boolean }> {
  const wallet = new PublicKey(walletAddress);
  const ata = await getAssociatedTokenAddress(SKR_MINT, wallet);

  try {
    await getAccount(heliusConnection, ata, 'confirmed');
    return { ataAddress: ata, needsCreate: false };
  } catch {
    return { ataAddress: ata, needsCreate: true };
  }
}

/**
 * Build a transaction to create the $SKR ATA for a wallet (if it doesn't exist).
 * @param payerAddress - Base58 address of the fee payer
 * @param ownerAddress - Base58 address of the ATA owner
 */
export async function buildCreateSKRATATransaction(
  payerAddress: string,
  ownerAddress: string,
): Promise<Transaction> {
  const payer = new PublicKey(payerAddress);
  const owner = new PublicKey(ownerAddress);
  const ata = await getAssociatedTokenAddress(SKR_MINT, owner);

  const tx = new Transaction();
  tx.add(
    createAssociatedTokenAccountInstruction(
      payer,
      ata,
      owner,
      SKR_MINT,
    ),
  );

  const { blockhash } = await heliusConnection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.feePayer = payer;

  return tx;
}

/**
 * Build a $SKR transfer transaction from the GROVE reward pool to a user.
 * This transaction must be signed by the GROVE reward wallet (server-side via Edge Function).
 * @param fromWallet - GROVE reward pool wallet (base58)
 * @param toWallet - Recipient wallet (base58)
 * @param amountSKR - Amount in 9-decimal base units (bigint)
 */
export async function buildSKRRewardTransferTransaction(
  fromWallet: string,
  toWallet: string,
  amountSKR: bigint,
): Promise<Transaction> {
  const from = new PublicKey(fromWallet);
  const to = new PublicKey(toWallet);

  const fromATA = await getAssociatedTokenAddress(SKR_MINT, from);
  const toATA = await getAssociatedTokenAddress(SKR_MINT, to);

  const tx = new Transaction();

  // Ensure recipient ATA exists
  try {
    await getAccount(heliusConnection, toATA, 'confirmed');
  } catch {
    tx.add(
      createAssociatedTokenAccountInstruction(
        from,
        toATA,
        to,
        SKR_MINT,
      ),
    );
  }

  tx.add(
    createTransferInstruction(
      fromATA,
      toATA,
      from,
      amountSKR,
      [],
      SPL_TOKEN_PROGRAM_ID,
    ),
  );

  const { blockhash } = await heliusConnection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.feePayer = from;

  return tx;
}

/**
 * Format a raw $SKR amount (9-decimal bigint) as a display string.
 * @param rawAmount - Raw token amount in base units
 */
function formatSKRDisplay(rawAmount: bigint): string {
  const divisor = 1_000_000_000n;
  const whole = rawAmount / divisor;
  const fraction = rawAmount % divisor;
  const fractionStr = fraction.toString().padStart(9, '0').slice(0, 2);
  return `${whole.toLocaleString()}.${fractionStr} SKR`;
}
