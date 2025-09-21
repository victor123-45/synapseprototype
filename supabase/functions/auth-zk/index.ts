import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { corsHeaders } from '../_shared/cors.ts'
import { supabaseAdmin } from '../_shared/supabaseAdmin.ts'
import { jwtDecode } from "https://esm.sh/jwt-decode@4.0.0";

interface DecodedJwt {
  sub: string;
  name?: string;
  email?: string;
}

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { id_token } = await req.json();
    if (!id_token) throw new Error("Missing id_token");

    const decodedJwt = jwtDecode<DecodedJwt>(id_token);
    const googleId = decodedJwt.sub;

    // Use Supabase Admin to sign in the user. This will create a new user
    // in auth.users if they don't exist.
    const { data, error } = await supabaseAdmin.auth.signInWithIdToken({
        provider: 'google',
        token: id_token,
    });

    if (error) throw error;

    // The trigger `on_auth_user_created` will handle creating the public.users profile.
    // We just need to ensure the zk_session is set.
    if (data.user) {
        await supabaseAdmin
            .from('users')
            .update({ zk_session: googleId })
            .eq('id', data.user.id);
    }
    
    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
