-- Create prop_bets table to store the 25 questions
CREATE TABLE public.prop_bets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question_text TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  category TEXT NOT NULL,
  correct_answer TEXT,
  is_text_input BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create users table for players (simple name-based auth, no Supabase Auth)
CREATE TABLE public.users (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  group_name TEXT NOT NULL,
  total_score INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_answers table to store predictions
CREATE TABLE public.user_answers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  prop_bet_id UUID NOT NULL REFERENCES public.prop_bets(id) ON DELETE CASCADE,
  answer TEXT NOT NULL,
  is_correct BOOLEAN,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, prop_bet_id)
);

-- Enable RLS on all tables
ALTER TABLE public.prop_bets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_answers ENABLE ROW LEVEL SECURITY;

-- prop_bets is publicly readable (questions are public)
CREATE POLICY "Anyone can view prop bets" 
ON public.prop_bets 
FOR SELECT 
USING (true);

-- Only allow updates to prop_bets for setting correct answers (admin functionality)
-- Since there's no auth, we'll make this open but in production you'd want to secure this
CREATE POLICY "Anyone can update prop bets" 
ON public.prop_bets 
FOR UPDATE 
USING (true);

-- users table: anyone can create and view users
CREATE POLICY "Anyone can create users" 
ON public.users 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can view users" 
ON public.users 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can update users" 
ON public.users 
FOR UPDATE 
USING (true);

-- user_answers: anyone can create and view answers
CREATE POLICY "Anyone can create answers" 
ON public.user_answers 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can view answers" 
ON public.user_answers 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can update answers" 
ON public.user_answers 
FOR UPDATE 
USING (true);

-- Enable realtime for users table (for live leaderboard)
ALTER PUBLICATION supabase_realtime ADD TABLE public.users;

-- Seed the 25 prop bet questions from the CSV data
INSERT INTO public.prop_bets (question_text, options, category, is_text_input, sort_order) VALUES
-- Pre-Game Questions (1-5)
('What will be the result of the opening coin toss?', '["Heads", "Tails"]'::jsonb, 'Pre-Game', false, 1),
('Which team will win the coin toss?', '["Chiefs", "Eagles"]'::jsonb, 'Pre-Game', false, 2),
('What will the team that wins the coin toss choose?', '["Kick", "Receive", "Defer"]'::jsonb, 'Pre-Game', false, 3),
('Will either team score on their opening drive?', '["Yes", "No"]'::jsonb, 'Pre-Game', false, 4),
('How will the first score of the game happen?', '["Touchdown", "Field Goal", "Safety"]'::jsonb, 'Pre-Game', false, 5),

-- Commercial Questions (6-8)
('Which brand will have the first commercial of the game?', '[]'::jsonb, 'Commercial', true, 6),
('Will there be a movie trailer during the first commercial break?', '["Yes", "No"]'::jsonb, 'Commercial', false, 7),
('How many car commercials will air in the first half?', '["0-2", "3-5", "6+"]'::jsonb, 'Commercial', false, 8),

-- First Half Questions (9-14)
('Who will score the first touchdown?', '["Chiefs Player", "Eagles Player", "No TD in 1st Half"]'::jsonb, 'First Half', false, 9),
('What will the total points scored in the first half be? (Over/Under 23.5)', '["Over 23.5", "Under 23.5"]'::jsonb, 'First Half', false, 10),
('Will there be a successful 2-point conversion in the first half?', '["Yes", "No"]'::jsonb, 'First Half', false, 11),
('Will either team score 3 unanswered touchdowns?', '["Yes", "No"]'::jsonb, 'First Half', false, 12),
('What will be the longest field goal in the first half?', '["Under 40 yards", "40-49 yards", "50+ yards", "No FG"]'::jsonb, 'First Half', false, 13),
('Which quarter will have more total points?', '["1st Quarter", "2nd Quarter", "Tie"]'::jsonb, 'First Half', false, 14),

-- Halftime Questions (15-18)
('Who is performing at halftime?', '[]'::jsonb, 'Halftime', true, 15),
('Will there be a special guest performer?', '["Yes", "No"]'::jsonb, 'Halftime', false, 16),
('What color will the main performer wear?', '["Red", "Blue", "White", "Black", "Other"]'::jsonb, 'Halftime', false, 17),
('Will pyrotechnics be used during the halftime show?', '["Yes", "No"]'::jsonb, 'Halftime', false, 18),

-- Second Half Questions (19-22)
('Who will score the first touchdown of the second half?', '["Chiefs Player", "Eagles Player", "No TD in 3rd Quarter"]'::jsonb, 'Second Half', false, 19),
('Will there be a turnover in the 4th quarter?', '["Yes", "No"]'::jsonb, 'Second Half', false, 20),
('Will the game go to overtime?', '["Yes", "No"]'::jsonb, 'Second Half', false, 21),
('What will the total combined score be?', '["Under 45", "45-55", "56-65", "Over 65"]'::jsonb, 'Second Half', false, 22),

-- Post-Game Questions (23-25)
('Who will win Super Bowl 60?', '["Chiefs", "Eagles"]'::jsonb, 'Post-Game', false, 23),
('Who will be named Super Bowl MVP?', '[]'::jsonb, 'Post-Game', true, 24),
('What will be the winning team''s margin of victory?', '["1-3 points", "4-7 points", "8-14 points", "15+ points"]'::jsonb, 'Post-Game', false, 25);