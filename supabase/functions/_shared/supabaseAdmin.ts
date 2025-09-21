import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Fix: Add a type declaration for the Deno global object which is available in Supabase Edge Functions.
declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
};

// Create a Supabase client with the service role key
export const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);