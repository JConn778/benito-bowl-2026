-- Fix vulnerability #1: users table UPDATE policy is broken
-- The current policy "Users can update their own profile" uses USING (id = id) which always evaluates to true

-- Drop the broken UPDATE policy
DROP POLICY IF EXISTS "Users can update their own profile" ON public.users;

-- Create a restrictive policy that blocks all client-side updates
-- Updates will only be allowed via Edge Functions using service role
CREATE POLICY "Block all client updates to users"
ON public.users
FOR UPDATE
USING (false);