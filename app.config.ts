import type { ExpoConfig, ConfigContext } from 'expo/config';

/**
 * Expo application configuration for GROVE.
 * Uses environment variables via expo-constants for all secrets.
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Grove',
  slug: 'grove',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#0A0F0D',
  },
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.grove.app',
    infoPlist: {
      NSCameraUsageDescription: 'Grove uses your camera to capture commitment proof photos and videos.',
      NSMicrophoneUsageDescription: 'Grove uses your microphone to record commitment proof videos.',
      NSPhotoLibraryUsageDescription: 'Grove accesses your photo library to select proof media.',
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0A0F0D',
    },
    package: 'com.grove.app',
    permissions: [
      'android.permission.CAMERA',
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.VIBRATE',
      'android.permission.RECEIVE_BOOT_COMPLETED',
    ],
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-camera',
    [
      'expo-notifications',
      {
        icon: './assets/notification-icon.png',
        color: '#22C55E',
        sounds: ['./assets/sounds/checkin.wav'],
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          compileSdkVersion: 34,
          targetSdkVersion: 34,
          minSdkVersion: 26,
        },
        ios: {
          deploymentTarget: '16.0',
        },
      },
    ],
  ],
  scheme: 'grove',
  experiments: {
    typedRoutes: true,
  },
  extra: {
    // Supabase
    supabaseUrl: process.env['SUPABASE_URL'],
    supabaseAnonKey: process.env['SUPABASE_ANON_KEY'],
    // Helius
    heliusApiKey: process.env['HELIUS_API_KEY'],
    // Support legacy HELIUS_API_URL naming as fallback.
    heliusRpcUrl:
      process.env['HELIUS_RPC_URL'] ??
      process.env['HELIUS_API_URL'] ??
      'https://api.devnet.solana.com',
    // Solana
    solanaNetwork: process.env['SOLANA_NETWORK'] ?? 'devnet',
    solanaKitFallbackSecretKey: process.env['SOLANA_KIT_FALLBACK_SECRET_KEY'],
    groveRewardWallet: process.env['GROVE_REWARD_WALLET'],
    groveProgramId: process.env['GROVE_PROGRAM_ID'],
    // Router
    router: {
      origin: false,
    },
    eas: {
      projectId: process.env['EAS_PROJECT_ID'],
    },
  },
});
