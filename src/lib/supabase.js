import { createClient } from '@supabase/supabase-js';

// Only the public anon key is used in the browser.
// Security is enforced by PostgreSQL Row Level Security, not by hiding this key.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// When env vars are missing we still create a client with placeholder values so
// imports do not crash; the app shows a setup screen instead (see App.jsx).
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);
