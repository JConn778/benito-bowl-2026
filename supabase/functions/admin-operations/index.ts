import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-admin-password',
};

// Server-side password validation - not exposed in client code
const ADMIN_PASSWORD = Deno.env.get('ADMIN_PASSWORD') || 'DtMF';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate admin password from header
    const adminPassword = req.headers.get('x-admin-password');
    if (adminPassword !== ADMIN_PASSWORD) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { action, ...params } = await req.json();

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    switch (action) {
      case 'save_and_grade': {
        const { answers } = params;
        
        // Update correct answers for all prop bets
        for (const [betId, answer] of Object.entries(answers)) {
          await supabase
            .from('prop_bets')
            .update({ correct_answer: answer || null })
            .eq('id', betId);
        }

        // Get all prop bets with updated answers
        const { data: propBets } = await supabase
          .from('prop_bets')
          .select('id, correct_answer');

        // Grade all user answers
        const { data: allAnswers } = await supabase
          .from('user_answers')
          .select('*');

        // Update is_correct for each answer
        for (const userAnswer of allAnswers || []) {
          const bet = propBets?.find(b => b.id === userAnswer.prop_bet_id);
          if (bet?.correct_answer) {
            const isCorrect = userAnswer.answer.toLowerCase().trim() === 
                             bet.correct_answer.toLowerCase().trim();
            await supabase
              .from('user_answers')
              .update({ is_correct: isCorrect })
              .eq('id', userAnswer.id);
          }
        }

        // Calculate and update scores for each user
        const { data: users } = await supabase.from('users').select('id');

        for (const user of users || []) {
          const { data: userAnswers } = await supabase
            .from('user_answers')
            .select('is_correct')
            .eq('user_id', user.id);

          const score = userAnswers?.filter(a => a.is_correct === true).length || 0;

          await supabase
            .from('users')
            .update({ total_score: score })
            .eq('id', user.id);
        }

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'delete_user': {
        const { user_id } = params;
        
        // Delete user answers first
        await supabase
          .from('user_answers')
          .delete()
          .eq('user_id', user_id);

        // Delete the user
        await supabase
          .from('users')
          .delete()
          .eq('id', user_id);

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'get_admin_data': {
        // Fetch prop bets
        const { data: propBets } = await supabase
          .from('prop_bets')
          .select('*')
          .order('sort_order');

        // Get stats
        const { count: totalUsers } = await supabase
          .from('users')
          .select('*', { count: 'exact', head: true });

        const { data: usersWithAnswers } = await supabase
          .from('user_answers')
          .select('user_id')
          .limit(1000);

        const uniqueUsers = new Set(usersWithAnswers?.map(a => a.user_id) || []);

        // Fetch all users
        const { data: allUsers } = await supabase
          .from('users')
          .select('*')
          .order('name');

        // Fetch all user answers for admin view
        const { data: allUserAnswers } = await supabase
          .from('user_answers')
          .select('*');

        // Fetch settings
        const { data: settings } = await supabase
          .from('app_settings')
          .select('submissions_locked')
          .eq('id', 'global')
          .single();

        return new Response(
          JSON.stringify({
            propBets: propBets || [],
            stats: {
              totalUsers: totalUsers || 0,
              answeredUsers: uniqueUsers.size
            },
            users: allUsers || [],
            userAnswers: allUserAnswers || [],
            submissionsLocked: settings?.submissions_locked || false
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'toggle_submissions_lock': {
        const { locked } = params;
        
        await supabase
          .from('app_settings')
          .update({ submissions_locked: locked, updated_at: new Date().toISOString() })
          .eq('id', 'global');

        return new Response(
          JSON.stringify({ success: true, locked }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'clear_answer': {
        const { bet_id } = params;
        
        // Clear the correct answer for this bet
        await supabase
          .from('prop_bets')
          .update({ correct_answer: null })
          .eq('id', bet_id);

        // Clear is_correct for all user answers to this bet
        await supabase
          .from('user_answers')
          .update({ is_correct: null })
          .eq('prop_bet_id', bet_id);

        // Recalculate scores for all users
        const { data: users } = await supabase.from('users').select('id');

        for (const user of users || []) {
          const { data: userAnswers } = await supabase
            .from('user_answers')
            .select('is_correct')
            .eq('user_id', user.id);

          const score = userAnswers?.filter(a => a.is_correct === true).length || 0;

          await supabase
            .from('users')
            .update({ total_score: score })
            .eq('id', user.id);
        }

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'clear_all_answers': {
        // Clear all correct answers
        await supabase
          .from('prop_bets')
          .update({ correct_answer: null })
          .neq('id', '00000000-0000-0000-0000-000000000000'); // Update all

        // Clear all is_correct flags
        await supabase
          .from('user_answers')
          .update({ is_correct: null })
          .neq('id', '00000000-0000-0000-0000-000000000000'); // Update all

        // Reset all user scores to 0
        await supabase
          .from('users')
          .update({ total_score: 0 })
          .neq('id', '00000000-0000-0000-0000-000000000000'); // Update all

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
