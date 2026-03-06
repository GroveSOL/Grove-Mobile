/**
 * Runtime polyfills required by Solana dependencies on React Native.
 */
import { Buffer } from 'buffer';

if (typeof globalThis.Buffer === 'undefined') {
  globalThis.Buffer = Buffer;
}
