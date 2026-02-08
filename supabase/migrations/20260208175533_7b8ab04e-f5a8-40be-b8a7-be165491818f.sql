-- Add achievements column to users table
ALTER TABLE public.users 
ADD COLUMN achievements text[] NOT NULL DEFAULT '{}';

-- Add comment for clarity
COMMENT ON COLUMN public.users.achievements IS 'Array of achievement codes: fun_facts_complete, spanish_complete';