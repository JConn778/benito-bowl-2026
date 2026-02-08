-- Allow deleting users (for admin functionality)
CREATE POLICY "Anyone can delete users"
ON public.users
FOR DELETE
USING (true);

-- Also allow deleting user_answers when a user is deleted
CREATE POLICY "Anyone can delete answers"
ON public.user_answers
FOR DELETE
USING (true);