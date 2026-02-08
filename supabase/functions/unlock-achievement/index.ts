import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { user_id, achievement } = await req.json();

    if (!user_id || !achievement) {
      return new Response(
        JSON.stringify({ error: 'user_id and achievement are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate achievement type
    const validAchievements = ['fun_facts_complete', 'spanish_complete'];
    if (!validAchievements.includes(achievement)) {
      return new Response(
        JSON.stringify({ error: 'Invalid achievement type' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Get current user achievements
    const { data: user, error: fetchError } = await supabase
      .from('users')
      .select('achievements')
      .eq('id', user_id)
      .single();

    if (fetchError) {
      return new Response(
        JSON.stringify({ error: 'User not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const currentAchievements: string[] = user.achievements || [];

    // Check if already has this achievement
    if (currentAchievements.includes(achievement)) {
      return new Response(
        JSON.stringify({ success: true, message: 'Achievement already unlocked', achievements: currentAchievements }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Add new achievement
    const newAchievements = [...currentAchievements, achievement];

    const { error: updateError } = await supabase
      .from('users')
      .update({ achievements: newAchievements })
      .eq('id', user_id);

    if (updateError) throw updateError;

    return new Response(
      JSON.stringify({ success: true, achievements: newAchievements }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
