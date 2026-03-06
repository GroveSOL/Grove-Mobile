/**
 * Wallet gateway that prefers Solana Mobile Wallet Adapter and falls back to @solana/kit signing.
 */
import { Buffer } from 'buffer';
import Constants from 'expo-constants';
import {
  createKeyPairFromBytes,
  createKeyPairFromPrivateKeyBytes,
  generateKeyPair,
  getAddressFromPublicKey,
  getBase58Encoder,
  signBytes,
} from '@solana/kit';
import { transact } from '@solana-mobile/mobile-wallet-adapter-protocol-web3js';
import { PublicKey, Transaction, VersionedTransaction } from '@solana/web3.js';
import type { WalletProvider } from '../stores/wallet.store';
import { sendSignedWireTransactionWithSolanaKit } from './solanaKit.service';
import { serializeSignedTransactionForBroadcast } from '../utils/solanaTx';
import { isMissingMobileWalletProviderError } from '../utils/mobileWalletErrors';

const extra = Constants.expoConfig?.extra as Record<string, unknown> | undefined;
const configuredFallbackSecretKey = extra?.['solanaKitFallbackSecretKey'];
const rawSolanaNetwork =
  typeof extra?.['solanaNetwork'] === 'string' && extra?.['solanaNetwork']
    ? extra['solanaNetwork']
    : 'devnet';
const solanaCluster: 'mainnet-beta' | 'devnet' | 'testnet' =
  rawSolanaNetwork === 'devnet' || rawSolanaNetwork === 'testnet'
    ? rawSolanaNetwork
    : 'devnet';

interface FallbackSigner {
  address: string;
  keyPair: {
    publicKey: CryptoKey;
    privateKey: CryptoKey;
  };
}

export interface ConnectWalletResult {
  publicKey: PublicKey;
  walletProvider: WalletProvider;
  usedFallback: boolean;
}

export interface SignAndSendResult {
  signature: string;
  walletProvider: WalletProvider;
  usedFallback: boolean;
}

let fallbackSignerPromise: Promise<FallbackSigner> | null = null;

function assertSecretKeyLength(secretKeyBytes: Uint8Array): Uint8Array {
  if (secretKeyBytes.length !== 32 && secretKeyBytes.length !== 64) {
    throw new Error(
      'SOLANA_KIT_FALLBACK_SECRET_KEY must be 32-byte private key or 64-byte secret key',
    );
  }
  return secretKeyBytes;
}

function parseSecretKeyArray(raw: string): Uint8Array | null {
  const asJson = raw.startsWith('[') ? raw : null;
  if (!asJson) return null;

  const parsed = JSON.parse(asJson);
  if (!Array.isArray(parsed)) {
    throw new Error('SOLANA_KIT_FALLBACK_SECRET_KEY JSON must be an array of bytes');
  }
  const bytes = parsed.map((value) => {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 255) {
      throw new Error('SOLANA_KIT_FALLBACK_SECRET_KEY array values must be integers in [0,255]');
    }
    return value;
  });

  return new Uint8Array(bytes);
}

function parseSecretKeyCsv(raw: string): Uint8Array | null {
  if (!raw.includes(',')) return null;

  const parts = raw.split(',').map((part) => part.trim());
  if (parts.some((part) => part.length === 0)) {
    throw new Error('SOLANA_KIT_FALLBACK_SECRET_KEY contains empty comma-separated byte values');
  }

  const bytes = parts.map((part) => {
    const parsed = Number(part);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 255) {
      throw new Error('SOLANA_KIT_FALLBACK_SECRET_KEY CSV values must be integers in [0,255]');
    }
    return parsed;
  });

  return new Uint8Array(bytes);
}

function parseSecretKeyBase58(raw: string): Uint8Array | null {
  try {
    const encoded = getBase58Encoder().encode(raw);
    const bytes = new Uint8Array(encoded.byteLength);
    for (let i = 0; i < encoded.byteLength; i += 1) {
      bytes[i] = encoded[i] ?? 0;
    }
    return bytes;
  } catch {
    return null;
  }
}

function parseSecretKeyBase64(raw: string): Uint8Array | null {
  try {
    const bytes = Buffer.from(raw, 'base64');
    if (bytes.length === 0) return null;
    return new Uint8Array(bytes);
  } catch {
    return null;
  }
}

function parseConfiguredFallbackSecretKey(raw: string): Uint8Array {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('SOLANA_KIT_FALLBACK_SECRET_KEY is empty');
  }

  const parsed =
    parseSecretKeyArray(trimmed) ??
    parseSecretKeyCsv(trimmed) ??
    parseSecretKeyBase58(trimmed) ??
    parseSecretKeyBase64(trimmed);

  if (!parsed) {
    throw new Error(
      'SOLANA_KIT_FALLBACK_SECRET_KEY must be JSON byte array, CSV byte list, base58, or base64',
    );
  }

  return assertSecretKeyLength(parsed);
}

function parseWalletAccountAddress(address: string): PublicKey {
  const trimmed = address.trim();
  if (!trimmed) {
    throw new Error('Wallet authorization returned no account address');
  }

  // MWA account addresses are base64-encoded 32-byte public keys.
  const normalized = trimmed.replace(/-/g, '+').replace(/_/g, '/');
  const decoded = Buffer.from(normalized, 'base64');
  if (decoded.length === 32) {
    return new PublicKey(decoded);
  }

  // Compatibility fallback if a wallet returns base58.
  try {
    return new PublicKey(trimmed);
  } catch {
    throw new Error('Wallet authorization returned an invalid account address');
  }
}

async function createFallbackSigner(): Promise<FallbackSigner> {
  const rawSecret =
    typeof configuredFallbackSecretKey === 'string' ? configuredFallbackSecretKey.trim() : '';

  try {
    const keyPair = rawSecret
      ? await (() => {
          const parsed = parseConfiguredFallbackSecretKey(rawSecret);
          return parsed.length === 64
            ? createKeyPairFromBytes(parsed)
            : createKeyPairFromPrivateKeyBytes(parsed);
        })()
      : await generateKeyPair();

    const address = await getAddressFromPublicKey(keyPair.publicKey);
    return { address: String(address), keyPair };
  } catch (error) {
    throw new Error(
      `Unable to initialize @solana/kit fallback wallet: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
}

async function getFallbackSigner(): Promise<FallbackSigner> {
  if (!fallbackSignerPromise) {
    fallbackSignerPromise = createFallbackSigner().catch((error) => {
      fallbackSignerPromise = null;
      throw error;
    });
  }
  return fallbackSignerPromise;
}

function cloneVersionedTransaction(transaction: VersionedTransaction): VersionedTransaction {
  return VersionedTransaction.deserialize(transaction.serialize());
}

function cloneWalletTransaction(
  transaction: Transaction | VersionedTransaction,
): Transaction | VersionedTransaction {
  if (transaction instanceof VersionedTransaction) {
    return cloneVersionedTransaction(transaction);
  }
  return Transaction.from(transaction.serialize({ requireAllSignatures: false }));
}

function getTransactionMessageBytes(
  transaction: Transaction | VersionedTransaction,
): Uint8Array {
  if (transaction instanceof VersionedTransaction) {
    return transaction.message.serialize();
  }
  return transaction.serializeMessage();
}

async function connectWithMobileWallet(): Promise<PublicKey> {
  let accountAddress = '';

  await transact(async (wallet) => {
    const authResult = await wallet.authorize({
      cluster: solanaCluster,
      identity: {
        name: 'Grove',
        uri: 'https://grove.app',
        icon: 'icon.png',
      },
    });

    accountAddress = authResult.accounts[0]?.address ?? '';
  });

  if (!accountAddress) {
    throw new Error('Wallet authorization returned no account');
  }

  return parseWalletAccountAddress(accountAddress);
}

async function signAndSendWithMobileWallet(
  transaction: Transaction | VersionedTransaction,
  options?: { requestAuthorization?: boolean },
): Promise<string> {
  let txSignature = '';

  await transact(async (wallet) => {
    if (options?.requestAuthorization) {
      void (await wallet.authorize({
        cluster: solanaCluster,
        identity: {
          name: 'Grove',
          uri: 'https://grove.app',
          icon: 'icon.png',
        },
      }));
    }

    const signedTxs = await wallet.signTransactions({
      transactions: [transaction],
    });
    const signedTx = signedTxs[0];
    if (!signedTx) {
      throw new Error('Wallet did not return a signed transaction');
    }

    txSignature = await sendSignedWireTransactionWithSolanaKit(
      serializeSignedTransactionForBroadcast(signedTx),
    );
  });

  if (!txSignature) {
    throw new Error('Wallet transaction signing returned no signature');
  }

  return txSignature;
}

async function signAndSendWithSolanaKitFallback(
  transaction: Transaction | VersionedTransaction,
): Promise<string> {
  const fallbackSigner = await getFallbackSigner();
  const txToSign = cloneWalletTransaction(transaction);
  const messageBytes = getTransactionMessageBytes(txToSign);
  const signatureBytes = await signBytes(fallbackSigner.keyPair.privateKey, messageBytes);

  try {
    txToSign.addSignature(
      new PublicKey(fallbackSigner.address),
      Buffer.from(signatureBytes),
    );
  } catch (error) {
    throw new Error(
      `@solana/kit fallback signer cannot sign this transaction: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }

  return sendSignedWireTransactionWithSolanaKit(
    serializeSignedTransactionForBroadcast(txToSign),
  );
}

/**
 * Connects wallet via MWA and falls back to @solana/kit if Seed Vault provider is unavailable.
 */
export async function connectWalletWithFallback(): Promise<ConnectWalletResult> {
  try {
    const publicKey = await connectWithMobileWallet();
    return {
      publicKey,
      walletProvider: 'mwa',
      usedFallback: false,
    };
  } catch (error) {
    if (!isMissingMobileWalletProviderError(error)) {
      throw error;
    }

    const fallbackSigner = await getFallbackSigner();
    return {
      publicKey: new PublicKey(fallbackSigner.address),
      walletProvider: 'solana-kit',
      usedFallback: true,
    };
  }
}

/**
 * Signs and sends a transaction via MWA first, then @solana/kit fallback when Seed Vault is absent.
 */
export async function signAndSendTransactionWithWalletFallback(
  transaction: Transaction | VersionedTransaction,
  options?: { requestAuthorization?: boolean },
): Promise<SignAndSendResult> {
  try {
    const signature = await signAndSendWithMobileWallet(transaction, options);
    return {
      signature,
      walletProvider: 'mwa',
      usedFallback: false,
    };
  } catch (error) {
    if (!isMissingMobileWalletProviderError(error)) {
      throw error;
    }

    const signature = await signAndSendWithSolanaKitFallback(transaction);
    return {
      signature,
      walletProvider: 'solana-kit',
      usedFallback: true,
    };
  }
}
