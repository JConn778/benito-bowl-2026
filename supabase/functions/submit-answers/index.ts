import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Optional: set ADMIN_NOTIFY_EMAIL (and RESEND_API_KEY) to get an email when
// someone submits picks for the first time.
const ADMIN_EMAIL = Deno.env.get('ADMIN_NOTIFY_EMAIL');

const escapeHtml = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { user_id, answers } = await req.json();

    if (!user_id || !answers || !Array.isArray(answers)) {
      return new Response(
        JSON.stringify({ error: 'User ID and answers array required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Verify user exists and get their info
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, name, group_name')
      .eq('id', user_id)
      .single();

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid user' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Enforce the kickoff lock server-side, not just in the UI
    const { data: settings } = await supabase
      .from('app_settings')
      .select('submissions_locked')
      .eq('id', 'global')
      .single();
    if (settings?.submissions_locked) {
      return new Response(
        JSON.stringify({ error: 'Submissions are locked' }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if this is the user's first submission
    const { data: existingAnswers } = await supabase
      .from('user_answers')
      .select('id')
      .eq('user_id', user_id)
      .limit(1);

    const isFirstSubmission = !existingAnswers || existingAnswers.length === 0;

    // Validate and sanitize answers
    const sanitizedAnswers = answers.map((a: { prop_bet_id: string; answer: string }) => ({
      user_id,
      prop_bet_id: a.prop_bet_id,
      answer: String(a.answer).trim().slice(0, 500) // Limit answer length
    }));

    // Upsert answers
    const { error: upsertError } = await supabase
      .from('user_answers')
      .upsert(sanitizedAnswers, { onConflict: 'user_id,prop_bet_id' });

    if (upsertError) throw upsertError;

    // Send email notification only on first submission
    if (isFirstSubmission) {
      try {
        const resendKey = Deno.env.get('RESEND_API_KEY');
        if (resendKey && ADMIN_EMAIL) {
          const resend = new Resend(resendKey);
          await resend.emails.send({
            from: 'Benito Bowl <onboarding@resend.dev>',
            to: [ADMIN_EMAIL],
            subject: `🏈 Picks Submitted: ${String(user.name).slice(0, 60)}`,
            html: `
              <h2>Player Submitted Picks!</h2>
              <p><strong>Name:</strong> ${escapeHtml(user.name)}</p>
              <p><strong>Group:</strong> ${escapeHtml(user.group_name)}</p>
              <p><strong>Time:</strong> ${new Date().toUTCString()}</p>
            `,
          });
        }
      } catch (emailError) {
        // Log but don't fail the submission
        console.error('Failed to send notification email:', emailError);
      }
    }

    return new Response(
      JSON.stringify({ success: true }),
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
