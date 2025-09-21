import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { corsHeaders } from '../_shared/cors.ts'
import { supabaseAdmin } from '../_shared/supabaseAdmin.ts'

const TAP_REWARD = 0.001;
const MAX_SYN_PER_DAY_FROM_TAPS = 1.8;

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Get user from Authorization header
    const authHeader = req.headers.get('Authorization')!;
    const { data: { user } } = await supabaseAdmin.auth.getUser(authHeader.replace('Bearer ', ''));
    if (!user) throw new Error("User not found");

    // Get current balance and daily tap status
    let { data: balance, error: balanceError } = await supabaseAdmin
        .from('balances')
        .select('*')
        .eq('user_id', user.id)
        .single();

    if (balanceError || !balance) throw new Error("Could not fetch user balance");

    const now = new Date();
    const lastReset = new Date(balance.last_reset);

    // Reset daily cap if it's a new day (UTC)
    if (now.getUTCFullYear() > lastReset.getUTCFullYear() ||
        now.getUTCMonth() > lastReset.getUTCMonth() ||
        now.getUTCDate() > lastReset.getUTCDate()) 
    {
      const { data: updatedBalance, error: resetError } = await supabaseAdmin
        .from('balances')
        .update({ earned_today: 0, last_reset: now.toISOString() })
        .eq('user_id', user.id)
        .select()
        .single();
      
      if(resetError) throw resetError;
      balance = updatedBalance;
    }

    // Enforce daily cap
    if (balance.earned_today >= MAX_SYN_PER_DAY_FROM_TAPS) {
      return new Response(JSON.stringify({ message: "Daily tap limit reached" }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 429,
      });
    }
    
    // Record the tap for analytics
    await supabaseAdmin.from('taps').insert({ user_id: user.id });
    
    // Update balance
    const newSynBalance = balance.syn_balance + TAP_REWARD;
    const newEarnedToday = balance.earned_today + TAP_REWARD;

    const { error: updateError } = await supabaseAdmin
      .from('balances')
      .update({ syn_balance: newSynBalance, earned_today: newEarnedToday })
      .eq('user_id', user.id);
      
    if (updateError) throw updateError;
    
    return new Response(JSON.stringify({ success: true }), {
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
