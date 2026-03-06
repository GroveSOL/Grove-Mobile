/**
 * Helius RPC and webhook service for GROVE.
 * Uses Helius for enhanced RPC and DAS API calls.
 */
import { Connection } from '@solana/web3.js';
import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra as Record<string, unknown> | undefined;

const configuredRpcUrl = extra?.['heliusRpcUrl'] as string | undefined;
const configuredApiKey = extra?.['heliusApiKey'] as string | undefined;
const configuredNetwork = extra?.['solanaNetwork'] as string | undefined;

function getFallbackRpcUrl(network: string | undefined): string {
  switch (network) {
    case 'devnet':
      return 'https://api.devnet.solana.com';
    case 'testnet':
      return 'https://api.testnet.solana.com';
    default:
      return 'https://api.devnet.solana.com';
  }
}

function requireHeliusApiKey(): string {
  if (!configuredApiKey) {
    throw new Error(
      'Missing HELIUS_API_KEY. Set HELIUS_API_KEY to use Helius REST API features.',
    );
  }
  return configuredApiKey;
}

const rpcUrl = configuredRpcUrl ?? getFallbackRpcUrl(configuredNetwork);
/** Solana Connection using Helius enhanced RPC */
export const heliusConnection = new Connection(rpcUrl, 'confirmed');

/** Base URL for Helius REST API */
const HELIUS_API_BASE = `https://api.helius.xyz/v0`;

/**
 * Fetch enhanced transaction details from Helius.
 * @param signature - Solana transaction signature
 */
export async function getEnhancedTransaction(
  signature: string,
): Promise<Record<string, unknown>> {
  const heliusApiKey = requireHeliusApiKey();
  const url = `${HELIUS_API_BASE}/transactions?api-key=${heliusApiKey}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transactions: [signature] }),
  });
  if (!response.ok) {
    throw new Error(`Helius API error: ${response.status}`);
  }
  return response.json() as Promise<Record<string, unknown>>;
}

/**
 * Fetch token balances for a wallet using Helius DAS API.
 * @param walletAddress - Base58 wallet address
 */
export async function getTokenBalances(
  walletAddress: string,
): Promise<Record<string, unknown>[]> {
  const heliusApiKey = requireHeliusApiKey();
  const url = `${HELIUS_API_BASE}/addresses/${walletAddress}/balances?api-key=${heliusApiKey}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Helius API error: ${response.status}`);
  }
  const data = (await response.json()) as { tokens: Record<string, unknown>[] };
  return data.tokens;
}
