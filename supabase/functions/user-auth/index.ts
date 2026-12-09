import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    // Collapse runs of whitespace so "Office  Pool" and "Office Pool" are one group
    const name = String(body?.name ?? '').replace(/\s+/g, ' ').trim();
    const group_name = String(body?.group_name ?? '').replace(/\s+/g, ' ').trim();

    if (!name || !group_name) {
      return new Response(
        JSON.stringify({ error: 'Name and group are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Groups are created by players, so any name is allowed within limits
    // (the UI caps both at 40; names allow 100 so existing players can sign back in).
    if (name.length > 100 || group_name.length > 40) {
      return new Response(
        JSON.stringify({ error: 'Name or group is too long' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Check if user already exists
    const { data: existingUser, error: fetchError } = await supabase
      .from('users')
      .select('*')
      .eq('name', name)
      .eq('group_name', group_name)
      .maybeSingle();

    if (fetchError && fetchError.code !== 'PGRST116') {
      throw fetchError;
    }

    if (existingUser) {
      // User exists, return them
      return new Response(
        JSON.stringify({ user: existingUser, isNew: false }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create new user
    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert({ name, group_name })
      .select()
      .single();

    if (insertError) throw insertError;


    return new Response(
      JSON.stringify({ user: newUser, isNew: true }),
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
