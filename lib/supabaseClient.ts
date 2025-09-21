import { createClient } from '@supabase/supabase-js'

// Fix: Cast import.meta to any to resolve TypeScript errors about missing 'env' property.
const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase URL and Anon Key must be provided in .env file');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // In a real app, you might want to use localStorage for persistence.
    // In this environment, we disable it to avoid potential issues.
    persistSession: true,
  }
});