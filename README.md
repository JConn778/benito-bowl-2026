# Benito Bowl

I am building a mobile-first "Super Bowl 60 Prop Bet Party App" using Supabase and React. I have attached a CSV file containing the 25 actual questions and answer options for the game.

Please build the entire app with the following specifications:

1. THE DATABASE & SEEDING (CRITICAL)
   - Create a Supabase table named 'prop_bets'.
   - Columns: id, question_text, options (JSON array), category (e.g., Pre-Game, Game, Halftime), and correct_answer (nullable).
   - AUTOMATION INSTRUCTION: Use the attached CSV file to automatically populate this table.
     - Map "Question Title" from the CSV to 'question_text'.
     - Map "Answer Options" from the CSV to 'options'.
     - If the options are comma-separated (e.g., "Heads, Tails"), split them into a JSON array.
     - If the options say "[Text/Date/Time Answer]", make it a text input field instead of a dropdown.
   - Create a second table named 'users' with columns: name, group_name, and total_score.
   - Create a third table named 'user_answers' to store their predictions.

2. THE BRANDING (Super Bowl 60 Theme)
   - Background: Deep Purple (#240046).
   - Accents/Borders: International Orange (#F04A00).
   - Highlights/Buttons: Sunset Gold (#FFC72C).
   - Text: White, Bold, Sans-Serif.
   - Component Style: Modern "Glassmorphism" cards with slight transparency.

3. THE USER FLOW
   - Screen 1 (Login): 
     - Ask for "Player Name".
     - Ask for "Group" via a Dropdown. HARDCODE these 3 options: "Hyde Fam", "ALL FRIENDS group chat", "Kjar Fam".
   - Screen 2 ( The Betting Slip): 
     - Render the 25 questions from the database.
     - Use "Radio Buttons" or "Pills" for multiple choice questions.
     - Use "Text Input" for the text questions.
     - Include a "Submit Picks" button at the bottom.
   - Screen 3 (The Leaderboard): 
     - Show a Live Scoreboard ranked by total points.
     - Add a Toggle Switch at the top: "My Group" vs "Global".
     - If "My Group" is selected, filter the list to only show people in the user's group.

4. THE ADMIN PANEL (Hidden Route: /admin)
   - Create a secure page where I can see all 25 questions.
   - Add a way for me to select the "Winning Answer" for each question.
   - When I save a winner, trigger a function to:
     1. Grade all user answers.
     2. Update their 'total_score'.
     3. Refresh the Leaderboard instantly (Realtime).

5. TECHNICAL REQUIREMENTS
   - Use Supabase Realtime so the leaderboard updates without refreshing.
   - Ensure the app is fully responsive (mobile-first design).
   - Handle the CSV parsing intelligently to ensure no data is lost.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://benito-bowl-2026.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/cca5a083-d923-4b0f-a571-9f3b6dfeee14).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
