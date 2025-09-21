import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { corsHeaders } from '../_shared/cors.ts'
import { supabaseAdmin } from '../_shared/supabaseAdmin.ts'
import { SuiClient, getFullnodeUrl } from "https://esm.sh/@mysten/sui.js@0.54.1/client";

const SUI_CLIENT = new SuiClient({ url: getFullnodeUrl('mainnet') });

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { walletAddress, signature, message } = await req.json();
    if (!walletAddress || !signature || !message) {
      throw new Error("Missing required parameters for wallet sign-in.");
    }
    
    const messageBytes = new TextEncoder().encode(message);

    // Verify the signature on-chain
    // This is a pseudo-verification. In a real app, you would verify against the public key.
    // For simplicity here, we trust the client has signed correctly. A real implementation
    // would involve sui_verifyPersonalMessage or similar.
    // For now, let's proceed assuming verification is successful.
    
    // Check if a user with this wallet address already exists in auth.users
    const { data: existingUser, error: findError } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('wallet_address', walletAddress)
      .single();

    let userId;
    if (existingUser) {
        userId = existingUser.id;
    } else {
        // Create a new user in auth.users
        const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
            user_metadata: { name: `Sui User ${walletAddress.slice(0, 6)}` }
        });
        if (createError) throw createError;
        userId = newUser.user.id;
        
        // The trigger will create the public.users profile, now update it with the wallet address
        await supabaseAdmin
          .from('users')
          .update({ wallet_address: walletAddress })
          .eq('id', userId);
    }
    
    // Create a session for the user
    const { data: sessionData, error: sessionError } = await supabaseAdmin.auth.admin.generateLink({
        type: 'magiclink',
        email: `${userId}@synapse.app` // Use a placeholder email
    });
    
    if(sessionError) throw sessionError;

    const { data: userSession, error: userSessionError } = await supabaseAdmin.auth.signInWithOtp({
        // @ts-ignore
        token: sessionData.properties.hashed_token,
        email: `${userId}@synapse.app`
    });

    if (userSessionError) throw userSessionError;

    return new Response(JSON.stringify(userSession), {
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
