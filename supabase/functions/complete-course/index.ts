import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { corsHeaders } from '../_shared/cors.ts'
import { supabaseAdmin } from '../_shared/supabaseAdmin.ts'

const LEVEL_UP_XP_THRESHOLD = 200;

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { courseId, reward, xp } = await req.json();

    // Get user from Authorization header
    const authHeader = req.headers.get('Authorization')!;
    const { data: { user } } = await supabaseAdmin.auth.getUser(authHeader.replace('Bearer ', ''));
    if (!user) throw new Error("User not found");
    
    // Check if course already completed to prevent duplicate rewards
    const { data: existingProgress, error: progressError } = await supabaseAdmin
      .from('course_progress')
      .select('id')
      .eq('user_id', user.id)
      .eq('course_id', courseId)
      .single();

    if (existingProgress) {
        return new Response(JSON.stringify({ message: "Course already completed" }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 409,
        });
    }

    // Record course completion
    await supabaseAdmin.from('course_progress').insert({ user_id: user.id, course_id: courseId });

    // Update user's balance and XP
    const { data: currentBalance, error: balanceError } = await supabaseAdmin
        .from('balances')
        .select('syn_balance, xp, level')
        .eq('user_id', user.id)
        .single();
    
    if (balanceError || !currentBalance) throw new Error("Could not fetch user balance");

    const newXp = currentBalance.xp + xp;
    const newLevel = Math.floor(newXp / LEVEL_UP_XP_THRESHOLD) + 1;
    const newSynBalance = currentBalance.syn_balance + reward;

    const { error: updateError } = await supabaseAdmin
      .from('balances')
      .update({ 
        syn_balance: newSynBalance, 
        xp: newXp,
        level: newLevel
       })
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
