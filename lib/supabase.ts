import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_KEY;

if (!url || !anonKey) {
  console.warn(
    'EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_KEY missing — Supabase client will be null'
  );
}

/**
 * Supabase client for the Expo/React Native app.
 * Uses the publishable (anon) key — safe for client; RLS applies.
 * Use for auth, realtime, or querying tables from the app.
 */
export const supabase =
  url && anonKey ? createClient(url, anonKey) : null;
