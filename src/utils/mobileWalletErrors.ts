/**
 * Helpers for translating low-level Solana Mobile wallet adapter errors
 * into user-facing messages.
 */

const MISSING_PROVIDER_PATTERNS = [
  'error_wallet_not_found',
  'found no installed wallet that supports the mobile wallet protocol',
  'provider.com.solanamobile.seedvault.wallet.v1.walletprovider',
  'expected to find a valid contentprovider for this authority',
  'no mobile wallet adapter providers found',
  'failed to find provider.com.solanamobile.seedvault.wallet.v1.walletprovider',
];

function flattenErrorText(error: unknown): string {
  if (error == null) return '';
  if (typeof error === 'string') return error;
  if (typeof error === 'number' || typeof error === 'boolean') return String(error);

  if (error instanceof Error) {
    const causeText =
      'cause' in error ? flattenErrorText((error as Error & { cause?: unknown }).cause) : '';
    return [error.message, error.stack ?? '', causeText].filter(Boolean).join(' ');
  }

  if (typeof error === 'object') {
    const obj = error as Record<string, unknown>;
    return [
      typeof obj['message'] === 'string' ? obj['message'] : '',
      typeof obj['error'] === 'string' ? obj['error'] : '',
      typeof obj['details'] === 'string' ? obj['details'] : '',
      typeof obj['reason'] === 'string' ? obj['reason'] : '',
      (() => {
        try {
          return JSON.stringify(obj);
        } catch {
          return '';
        }
      })(),
    ]
      .filter(Boolean)
      .join(' ');
  }

  return String(error);
}

/**
 * Returns true when the error indicates no Solana Mobile wallet provider
 * (Seed Vault authority) is available on the device.
 */
export function isMissingMobileWalletProviderError(error: unknown): boolean {
  const message = flattenErrorText(error).toLowerCase();
  return MISSING_PROVIDER_PATTERNS.some((pattern) => message.includes(pattern));
}

/**
 * Converts wallet adapter errors into friendly, actionable copy.
 */
export function getMobileWalletErrorMessage(
  error: unknown,
  fallback = 'Wallet request failed',
): string {
  if (isMissingMobileWalletProviderError(error)) {
    return 'No Solana Mobile wallet provider found on this device. Install/update a Solana Mobile wallet provider (Seed Vault) or use a Seeker-compatible Android device.';
  }

  const message = error instanceof Error ? error.message : String(error ?? '');
  if (!message) return fallback;

  if (/rejected|cancelled|canceled|declined/i.test(message)) {
    return 'Request canceled in wallet.';
  }

  if (/non-base58|invalid public key/i.test(message)) {
    return 'Wallet returned an invalid address. Disconnect and connect again.';
  }

  return message;
}
