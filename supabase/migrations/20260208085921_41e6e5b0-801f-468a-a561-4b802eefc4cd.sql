-- Allow public read of user_answers since answers are locked after submission
-- and viewing others' picks is part of the social experience

DROP POLICY IF EXISTS "Block public read of user_answers" ON public.user_answers;

CREATE POLICY "Anyone can view submitted answers"
ON public.user_answers
FOR SELECT
USING (true);