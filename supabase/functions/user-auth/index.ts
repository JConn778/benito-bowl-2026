import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const ADMIN_EMAIL = 'jconnorhyde@gmail.com';

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { name, group_name } = await req.json();

    if (!name?.trim() || !group_name?.trim()) {
      return new Response(
        JSON.stringify({ error: 'Name and group are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate group name
    const validGroups = ['Hyde Fam', 'ALL FRIENDS group chat', 'Kjar Fam', 'Lara/Other'];
    if (!validGroups.includes(group_name)) {
      return new Response(
        JSON.stringify({ error: 'Invalid group name' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate name length
    if (name.trim().length > 100) {
      return new Response(
        JSON.stringify({ error: 'Name too long' }),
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
      .eq('name', name.trim())
      .eq('group_name', group_name)
      .single();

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
      .insert({ name: name.trim(), group_name })
      .select()
      .single();

    if (insertError) throw insertError;

    // Send email notification for new player (don't block the response)
    try {
      const resendKey = Deno.env.get('RESEND_API_KEY');
      if (resendKey) {
        const resend = new Resend(resendKey);
        await resend.emails.send({
          from: 'Benito Bowl <onboarding@resend.dev>',
          to: [ADMIN_EMAIL],
          subject: `🏈 New Player: ${name.trim()}`,
          html: `
            <h2>New Player Registered!</h2>
            <p><strong>Name:</strong> ${name.trim()}</p>
            <p><strong>Group:</strong> ${group_name}</p>
            <p><strong>Time:</strong> ${new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })}</p>
          `,
        });
      }
    } catch (emailError) {
      // Log but don't fail the registration
      console.error('Failed to send notification email:', emailError);
    }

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
