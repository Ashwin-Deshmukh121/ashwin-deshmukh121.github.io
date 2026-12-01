import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Browser Supabase client, or null when the build has no Supabase settings
 * (then the site shows only the sample teams). Only the public URL and
 * publishable key are used here; never put a secret in a VITE_ variable.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabase: SupabaseClient | null = url && key
  ? createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'scorebook-auth' },
    })
  : null;

export const db = () => {
  if (!supabase) throw new Error('This site is not connected to its database yet.');
  return supabase.schema('scorebook');
};
