import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-admin-password',
};

// Server-side password validation. Set the ADMIN_PASSWORD secret on the
// Supabase project; there is deliberately no fallback in source code.
const ADMIN_PASSWORD = Deno.env.get('ADMIN_PASSWORD');

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

// deno-lint-ignore no-explicit-any
async function regradeAll(supabase: any) {
  const { data: propBets } = await supabase.from('prop_bets').select('id, correct_answer');
  const { data: allAnswers } = await supabase.from('user_answers').select('id, user_id, prop_bet_id, answer, is_correct');
  const { data: users } = await supabase.from('users').select('id, total_score');

  const key = new Map<string, string | null>();
  (propBets || []).forEach((b: { id: string; correct_answer: string | null }) =>
    key.set(b.id, b.correct_answer ? b.correct_answer.toLowerCase().trim() : null));

  const scores = new Map<string, number>();
  const updates: Promise<unknown>[] = [];
  for (const a of allAnswers || []) {
    const correct = key.get(a.prop_bet_id);
    const isCorrect = correct ? a.answer.toLowerCase().trim() === correct : null;
    if (isCorrect) scores.set(a.user_id, (scores.get(a.user_id) || 0) + 1);
    if (isCorrect !== a.is_correct) {
      updates.push(supabase.from('user_answers').update({ is_correct: isCorrect }).eq('id', a.id));
    }
  }
  for (const u of users || []) {
    const score = scores.get(u.id) || 0;
    if (score !== u.total_score) {
      updates.push(supabase.from('users').update({ total_score: score }).eq('id', u.id));
    }
  }
  await Promise.all(updates);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate admin password from header
    if (!ADMIN_PASSWORD) {
      console.error('ADMIN_PASSWORD secret is not set');
      return json({ error: 'Admin is not configured' }, 503);
    }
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

        for (const [betId, answer] of Object.entries(answers || {})) {
          await supabase
            .from('prop_bets')
            .update({ correct_answer: String(answer || '').trim() || null })
            .eq('id', betId);
        }

        await regradeAll(supabase);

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

        await regradeAll(supabase);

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

      case 'add_question': {
        const { question_text, category, options, is_text_input } = params;
        const text = String(question_text || '').trim().slice(0, 300);
        const cat = String(category || '').trim().slice(0, 80);
        const opts = Array.isArray(options)
          ? options.map((o: unknown) => String(o).trim().slice(0, 80)).filter(Boolean).slice(0, 12)
          : [];
        if (!text || !cat || (!is_text_input && opts.length < 2)) {
          return json({ error: 'Question, category and at least two options are required' }, 400);
        }

        // New questions go at the end of their category (or the end of the list)
        const { data: existing } = await supabase.from('prop_bets').select('id, category, sort_order').order('sort_order');
        const inCat = (existing || []).filter((b: { category: string }) => b.category === cat);
        const maxAll = Math.max(0, ...(existing || []).map((b: { sort_order: number }) => b.sort_order));
        const after = inCat.length ? Math.max(...inCat.map((b: { sort_order: number }) => b.sort_order)) : maxAll;

        // Shift later questions down to keep numbering contiguous
        const shifts = (existing || [])
          .filter((b: { sort_order: number }) => b.sort_order > after)
          .map((b: { id: string; sort_order: number }) =>
            supabase.from('prop_bets').update({ sort_order: b.sort_order + 1 }).eq('id', b.id));
        await Promise.all(shifts);

        const { error } = await supabase.from('prop_bets').insert({
          question_text: text,
          category: cat,
          options: is_text_input ? [] : opts,
          is_text_input: !!is_text_input,
          sort_order: after + 1,
        });
        if (error) throw error;
        return json({ success: true });
      }

      case 'edit_question': {
        const { bet_id, question_text, category, options, is_text_input } = params;
        const text = String(question_text || '').trim().slice(0, 300);
        const cat = String(category || '').trim().slice(0, 80);
        const opts = is_text_input || !Array.isArray(options)
          ? []
          : [...new Set(options.map((o: unknown) => String(o).trim().slice(0, 80)).filter(Boolean))].slice(0, 12);
        if (!text || !cat || (!is_text_input && opts.length < 2)) {
          return json({ error: 'Question, category and at least two options are required' }, 400);
        }
        const { data: bet } = await supabase.from('prop_bets').select('correct_answer').eq('id', bet_id).single();
        const keepAnswer = bet?.correct_answer && (is_text_input || opts.includes(bet.correct_answer)) ? bet.correct_answer : null;
        const { error } = await supabase
          .from('prop_bets')
          .update({ question_text: text, category: cat, options: opts, is_text_input: !!is_text_input, correct_answer: keepAnswer })
          .eq('id', bet_id);
        if (error) throw error;
        // Picks for options that no longer exist are cleared
        if (!is_text_input) {
          const { data: picks } = await supabase.from('user_answers').select('id, answer').eq('prop_bet_id', bet_id);
          const stale = (picks || []).filter((a: { answer: string }) => !opts.includes(a.answer)).map((a: { id: string }) => a.id);
          if (stale.length) await supabase.from('user_answers').delete().in('id', stale);
        }
        await regradeAll(supabase);
        return json({ success: true });
      }

      case 'move_question': {
        const { bet_id, direction } = params;
        const { data: all } = await supabase.from('prop_bets').select('id, sort_order').order('sort_order');
        const list = all || [];
        const i = list.findIndex((b: { id: string }) => b.id === bet_id);
        const j = i + (direction === -1 ? -1 : 1);
        if (i < 0 || j < 0 || j >= list.length) return json({ success: true });
        [list[i], list[j]] = [list[j], list[i]];
        await Promise.all(list.map((b: { id: string; sort_order: number }, k: number) =>
          b.sort_order === k + 1 ? null : supabase.from('prop_bets').update({ sort_order: k + 1 }).eq('id', b.id)));
        return json({ success: true });
      }

      case 'import_questions': {
        const { questions, replace } = params;
        const rows = (Array.isArray(questions) ? questions : []).slice(0, 60).map((q: Record<string, unknown>) => {
          const isText = !!q.is_text_input;
          const opts = isText || !Array.isArray(q.options)
            ? []
            : [...new Set((q.options as unknown[]).map((o) => String(o).trim().slice(0, 80)).filter(Boolean))].slice(0, 12);
          return {
            question_text: String(q.question_text || '').trim().slice(0, 300),
            category: String(q.category || 'Questions').trim().slice(0, 80),
            options: opts,
            is_text_input: isText || opts.length < 2,
          };
        }).filter((q: { question_text: string }) => q.question_text);
        if (!rows.length) return json({ error: 'No questions to import' }, 400);

        let start = 0;
        if (replace) {
          await supabase.from('user_answers').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          await supabase.from('prop_bets').delete().neq('id', '00000000-0000-0000-0000-000000000000');
        } else {
          const { data: last } = await supabase.from('prop_bets').select('sort_order').order('sort_order', { ascending: false }).limit(1);
          start = last?.[0]?.sort_order || 0;
        }
        const { error } = await supabase
          .from('prop_bets')
          .insert(rows.map((q: Record<string, unknown>, i: number) => ({ ...q, sort_order: start + i + 1 })));
        if (error) throw error;
        await regradeAll(supabase);
        return json({ success: true, imported: rows.length });
      }

      case 'delete_question': {
        const { bet_id } = params;
        await supabase.from('user_answers').delete().eq('prop_bet_id', bet_id);
        await supabase.from('prop_bets').delete().eq('id', bet_id);

        // Renumber and re-score
        const { data: remaining } = await supabase.from('prop_bets').select('id, sort_order').order('sort_order');
        await Promise.all((remaining || []).map((b: { id: string; sort_order: number }, i: number) =>
          b.sort_order === i + 1 ? null : supabase.from('prop_bets').update({ sort_order: i + 1 }).eq('id', b.id)));
        await regradeAll(supabase);
        return json({ success: true });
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
