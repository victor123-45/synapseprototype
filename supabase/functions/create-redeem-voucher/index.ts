import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { corsHeaders } from '../_shared/cors.ts'
import { supabaseAdmin } from '../_shared/supabaseAdmin.ts'
import { Ed25519Keypair } from 'https://esm.sh/@mysten/sui.js@0.54.1/keypairs/ed25519'
import { fromB64, toB64 } from 'https://esm.sh/@mysten/sui.js@0.54.1/utils'
import { blake2b } from 'https://esm.sh/@noble/hashes@1.3.3/blake2b'

// Fix: Add a type declaration for the Deno global object which is available in Supabase Edge Functions.
declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
};

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { amount } = await req.json();
    const synAmount = parseInt(amount, 10);

    if (isNaN(synAmount) || synAmount <= 0) {
      throw new Error("Invalid redemption amount.");
    }

    // Get user from Authorization header
    const authHeader = req.headers.get('Authorization')!;
    const { data: { user } } = await supabaseAdmin.auth.getUser(authHeader.replace('Bearer ', ''));
    if (!user) throw new Error("User not found");

    // Get user's profile to find their wallet address
    const { data: profile, error: profileError } = await supabaseAdmin
        .from('users')
        .select('wallet_address')
        .eq('id', user.id)
        .single();
    
    if (profileError || !profile || !profile.wallet_address) {
        throw new Error("User profile or wallet address not found.");
    }
    
    // Atomically check and decrement the user's balance
    const { data: balanceResult, error: rpcError } = await supabaseAdmin.rpc('decrement_balance', {
        p_user_id: user.id,
        p_amount: synAmount
    });

    if (rpcError) throw new Error(rpcError.message);
    
    const result = (balanceResult as any)?.[0];
    if (!result || !result.sufficient_balance) {
        throw new Error("Insufficient $SYN balance.");
    }
    
    // Generate a secure, unique nonce
    const nonce = BigInt(Date.now());

    // Create the voucher payload using DataView for endian-safety
    const walletAddressBytes = new TextEncoder().encode(profile.wallet_address);
    const payloadSize = 8 + 8 + walletAddressBytes.length; // amount (u64) + nonce (u64) + address
    const buffer = new ArrayBuffer(payloadSize);
    const view = new DataView(buffer);
    
    let offset = 0;
    view.setBigUint64(offset, BigInt(synAmount), false); // false for big-endian
    offset += 8;
    view.setBigUint64(offset, nonce, false); // false for big-endian
    offset += 8;
    walletAddressBytes.forEach((byte, i) => view.setUint8(offset + i, byte));
    
    const voucherPayload = new Uint8Array(buffer);

    // Hash the payload
    const digest = blake2b(voucherPayload, { dkLen: 32 });

    // Sign the digest with the backend's private key
    const signingKey = Deno.env.get('BACKEND_SIGNING_KEY');
    if (!signingKey) throw new Error("Backend signing key is not configured.");
    
    const keypair = Ed25519Keypair.fromSecretKey(fromB64(signingKey));
    const signature = await keypair.sign(digest);

    return new Response(JSON.stringify({
      voucher: toB64(voucherPayload),
      signature: toB64(signature),
    }), {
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
