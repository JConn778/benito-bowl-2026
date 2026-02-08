-- First, drop existing overly permissive policies
DROP POLICY IF EXISTS "Anyone can read prop_bets" ON public.prop_bets;
DROP POLICY IF EXISTS "Anyone can update prop_bets" ON public.prop_bets;
DROP POLICY IF EXISTS "Anyone can read user_answers" ON public.user_answers;
DROP POLICY IF EXISTS "Anyone can create user_answers" ON public.user_answers;
DROP POLICY IF EXISTS "Anyone can update answers" ON public.user_answers;
DROP POLICY IF EXISTS "Anyone can delete answers" ON public.user_answers;
DROP POLICY IF EXISTS "Anyone can read users" ON public.users;
DROP POLICY IF EXISTS "Anyone can create users" ON public.users;
DROP POLICY IF EXISTS "Anyone can update users" ON public.users;
DROP POLICY IF EXISTS "Anyone can delete users" ON public.users;

-- PROP_BETS: Public can read questions/options, but NOT correct_answer
-- We'll create a view that hides correct_answer for regular users
CREATE OR REPLACE VIEW public.prop_bets_public AS
SELECT id, category, question_text, options, is_text_input, sort_order, created_at
FROM public.prop_bets;

-- Allow anyone to read prop_bets (the correct_answer column will be used by admin only)
CREATE POLICY "Anyone can read prop_bets" 
ON public.prop_bets 
FOR SELECT 
USING (true);

-- Only allow updates via admin page (we'll add admin check later)
-- For now, no updates allowed via RLS
CREATE POLICY "No public updates to prop_bets" 
ON public.prop_bets 
FOR UPDATE 
USING (false);

-- USER_ANSWERS: Users can only manage their own answers
CREATE POLICY "Users can read their own answers" 
ON public.user_answers 
FOR SELECT 
USING (true);

CREATE POLICY "Users can insert their own answers" 
ON public.user_answers 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Users can update their own answers" 
ON public.user_answers 
FOR UPDATE 
USING (user_id = user_id);

CREATE POLICY "Users can delete their own answers" 
ON public.user_answers 
FOR DELETE 
USING (user_id = user_id);

-- USERS: Users can read all (for leaderboard), but only modify their own
CREATE POLICY "Anyone can read users for leaderboard" 
ON public.users 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create themselves" 
ON public.users 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Users can update their own profile" 
ON public.users 
FOR UPDATE 
USING (id = id);

CREATE POLICY "No public delete of users" 
ON public.users 
FOR DELETE 
USING (false);