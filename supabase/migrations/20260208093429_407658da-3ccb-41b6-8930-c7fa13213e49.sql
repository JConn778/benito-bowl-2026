-- Create app settings table for global configuration
CREATE TABLE public.app_settings (
  id TEXT PRIMARY KEY DEFAULT 'global',
  submissions_locked BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Anyone can read settings
CREATE POLICY "Anyone can read app settings"
ON public.app_settings
FOR SELECT
USING (true);

-- Block all client-side updates (admin will use Edge Function)
CREATE POLICY "Block client updates to app_settings"
ON public.app_settings
FOR UPDATE
USING (false);

-- Insert the default row
INSERT INTO public.app_settings (id, submissions_locked) VALUES ('global', false);