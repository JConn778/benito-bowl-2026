

# 🏈 Super Bowl 60 Prop Bet Party App

## Branding & Theme
- **Deep Purple (#240046)** background, **International Orange (#F04A00)** accents, **Sunset Gold (#FFC72C)** buttons/highlights
- White bold sans-serif text throughout
- Glassmorphism card style with backdrop blur and slight transparency
- Mobile-first responsive design

---

## Database (Supabase)

### Tables
1. **prop_bets** — `id`, `question_text`, `options` (JSON array), `category`, `correct_answer` (nullable), `is_text_input` (boolean)
2. **users** — `id`, `name`, `group_name`, `total_score` (default 0)
3. **user_answers** — `id`, `user_id` (FK → users), `prop_bet_id` (FK → prop_bets), `answer` (text)

### Data Seeding
- Parse the CSV to extract 25 real questions, skipping category headers and informational rows
- Categories derived from headers: Pre-Game, Commercial, First Half, Halftime, Second Half, Post-Game
- Text input questions identified by "[Text/Date/Time Answer]" pattern
- Realtime enabled on `users` table for live leaderboard

---

## Screens

### Screen 1 — Player Login
- Simple form: **Player Name** (text input) + **Group** (dropdown with "Hyde Fam", "ALL FRIENDS group chat", "Kjar Fam")
- Creates user record in database, stores session locally
- Big gold "Let's Go!" button

### Screen 2 — The Betting Slip
- Questions grouped by category with category headers
- **Multiple choice**: pill-style selectable buttons
- **Text input**: styled text field for open-ended questions
- Progress indicator showing how many answered
- Fixed bottom bar with "Submit Picks" button
- After submission, redirects to Leaderboard

### Screen 3 — The Leaderboard
- Toggle switch at top: **"My Group"** vs **"Global"**
- Ranked list showing player name, group, and score
- Current user highlighted
- **Realtime updates** — scores refresh live without page reload via Supabase Realtime subscriptions

### Admin Panel (`/admin`)
- Hidden route, no link in main navigation
- Lists all 25 questions with current correct answer status
- Dropdown/pill selector to set the winning answer for each question
- "Save & Grade" button that:
  1. Updates `correct_answer` on the prop_bet
  2. Compares all user answers and awards points
  3. Updates `total_score` on each user
  4. Leaderboard updates in realtime automatically

---

## Technical Highlights
- Supabase Realtime on the `users` table for live leaderboard
- CSV data seeded via SQL migration
- Simple name-based auth (no Supabase Auth — just a users table with name/group)
- Mobile-first layout optimized for phone use during the party

