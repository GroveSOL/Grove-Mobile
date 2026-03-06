import type { Transaction, VersionedTransaction } from '@solana/web3.js';

/**
 * Serializes a transaction before wallet signing.
 */
export function serializeTransactionForWalletSigning(
  tx: Transaction | VersionedTransaction,
): Uint8Array {
  const unknownTx = tx as unknown as {
    serialize: (options?: { requireAllSignatures?: boolean }) => Uint8Array;
  };

  try {
    return unknownTx.serialize({ requireAllSignatures: false });
  } catch {
    return unknownTx.serialize();
  }
}

/**
 * Serializes a fully signed transaction for RPC broadcast.
 */
export function serializeSignedTransactionForBroadcast(
  tx: Transaction | VersionedTransaction,
): Uint8Array {
  const unknownTx = tx as unknown as {
    serialize: () => Uint8Array;
  };

  return unknownTx.serialize();
}

export const serializeTransactionForSigning = serializeTransactionForWalletSigning;
