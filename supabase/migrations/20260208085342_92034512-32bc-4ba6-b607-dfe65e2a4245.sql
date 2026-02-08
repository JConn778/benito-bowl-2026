-- Fix vulnerability #3: prop_bets may have conflicting UPDATE policies
-- Drop any permissive UPDATE policies and ensure only restrictive one exists

DROP POLICY IF EXISTS "Anyone can update prop bets" ON public.prop_bets;
DROP POLICY IF EXISTS "No public updates to prop_bets" ON public.prop_bets;

-- Create single restrictive UPDATE policy
CREATE POLICY "Block all client updates to prop_bets"
ON public.prop_bets
FOR UPDATE
USING (false);

-- Also fix permissive INSERT policy on users table (causing linter warning)
DROP POLICY IF EXISTS "Users can create themselves" ON public.users;

-- Block direct inserts - will use Edge Function
CREATE POLICY "Block public insert of users"
ON public.users
FOR INSERT
WITH CHECK (false);

-- Fix DELETE policy on users (currently blocks all but should be explicit)
DROP POLICY IF EXISTS "No public delete of users" ON public.users;