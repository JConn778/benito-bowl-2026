-- Fix vulnerability #2: user_answers table allows public SELECT
-- This enables cheating by seeing other players' answers

-- Drop the overly permissive SELECT policies
DROP POLICY IF EXISTS "Anyone can view answers" ON public.user_answers;
DROP POLICY IF EXISTS "Users can read their own answers" ON public.user_answers;

-- Create restrictive SELECT policy - no client-side reads
-- Answers will be fetched through Edge Functions for authorized use cases
CREATE POLICY "Block public read of user_answers"
ON public.user_answers
FOR SELECT
USING (false);

-- Also fix the overly permissive INSERT policies
DROP POLICY IF EXISTS "Anyone can create answers" ON public.user_answers;
DROP POLICY IF EXISTS "Users can insert their own answers" ON public.user_answers;

-- Block direct inserts - will be handled via Edge Function
CREATE POLICY "Block public insert of user_answers"
ON public.user_answers
FOR INSERT
WITH CHECK (false);

-- Fix the broken UPDATE policy (user_id = user_id always true)
DROP POLICY IF EXISTS "Users can update their own answers" ON public.user_answers;

-- Block client-side updates
CREATE POLICY "Block public update of user_answers"
ON public.user_answers
FOR UPDATE
USING (false);

-- Fix DELETE policy  
DROP POLICY IF EXISTS "Users can delete their own answers" ON public.user_answers;

-- Block client-side deletes
CREATE POLICY "Block public delete of user_answers"
ON public.user_answers
FOR DELETE
USING (false);