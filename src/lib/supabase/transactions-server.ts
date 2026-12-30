import { createClient, SupabaseClient } from '@supabase/supabase-js';

let cachedServerClient: SupabaseClient | null = null;

/**
 * Server-only Supabase client for "kpns1935's Project" (transactions & dues ledger).
 * Uses TRANSACTIONS_SUPABASE_SECRET_KEY (or TRANSACTIONS_SUPABASE_SERVICE_ROLE_KEY)
 * so Row Level Security (RLS) can remain strictly enabled for public/browser users.
 * NEVER import this module from a Client Component.
 */
export function getTransactionsServerClient(): SupabaseClient {
  if (cachedServerClient) return cachedServerClient;

  const url =
    process.env.TRANSACTIONS_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_TRANSACTIONS_SUPABASE_URL ||
    'https://mumigktobshxonccrsxm.supabase.co';

  const secretKey =
    process.env.TRANSACTIONS_SUPABASE_SECRET_KEY ||
    process.env.TRANSACTIONS_SUPABASE_SERVICE_ROLE_KEY;

  if (!secretKey) {
    throw new Error(
      'Missing TRANSACTIONS_SUPABASE_SECRET_KEY on server. Please add it to .env.local and your hosting environment variables.'
    );
  }

  cachedServerClient = createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedServerClient;
}
