/**
 * Supabase client for GROVE.
 * Initialized with environment variables via expo-constants.
 */
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import type { Database } from '../types/supabase.types';

const extra = Constants.expoConfig?.extra as Record<string, unknown> | undefined;

const supabaseUrl = extra?.['supabaseUrl'] as string | undefined;
const supabaseAnonKey = extra?.['supabaseAnonKey'] as string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase configuration. Set SUPABASE_URL and SUPABASE_ANON_KEY.');
}

/** Typed Supabase client instance for GROVE */
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});
