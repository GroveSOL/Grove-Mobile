/**
 * Solana Kit RPC helpers for broadcasting signed transactions.
 */
import { Buffer } from 'buffer';
import Constants from 'expo-constants';
import { createSolanaRpc } from '@solana/kit';

const extra = Constants.expoConfig?.extra as Record<string, unknown> | undefined;
const configuredRpcUrl = extra?.['heliusRpcUrl'] as string | undefined;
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

const rpcUrl = configuredRpcUrl ?? getFallbackRpcUrl(configuredNetwork);
const rpc = createSolanaRpc(rpcUrl);

/**
 * Broadcasts a fully signed transaction using Solana Kit RPC.
 */
export async function sendSignedWireTransactionWithSolanaKit(
  signedWireTransaction: Uint8Array,
): Promise<string> {
  const base64WireTransaction = Buffer.from(signedWireTransaction).toString('base64');
  const signature = await rpc
    .sendTransaction(base64WireTransaction as Parameters<typeof rpc.sendTransaction>[0], { encoding: 'base64' })
    .send();


  return String(signature);
}
