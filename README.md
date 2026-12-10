# Benito Bowl

A mobile-first prop-pick game for game-day parties. Guests join with a name and a group, fill in a slip of prop questions, and the host locks picks at kickoff. As the game plays out the host sets the right answers, and a live leaderboard re-scores everyone instantly.

Built with React, TypeScript, Tailwind and shadcn/ui on a Supabase backend (Postgres with row-level security, edge functions and Realtime). Originally built in [Lovable](https://lovable.dev).

## How a game works

1. **Join**: players enter a name and pick a group, or create one (e.g. "Office Pool"). There are no accounts. The same name and group signs you back in.
2. **Pick**: every question is a tap-to-choose pill or a short text answer. Picks can be changed until kickoff.
3. **Kickoff**: the host locks submissions in the host panel (`/admin`). Until then other players' names and picks stay hidden.
4. **Grade**: the host taps the correct answer for each question as it happens. Scores update live on the leaderboard.

Side quests: Bad Bunny fun facts and lyric flashcards earn badges next to your name.

## Running your own

```sh
npm i
npm run dev
```

You need a Supabase project:

1. Apply the SQL in `supabase/migrations/` (it creates the tables, policies and a starter question set).
2. Deploy the edge functions in `supabase/functions/`.
3. Set these function secrets:
   - `ADMIN_PASSWORD` (required): the password for the host panel at `/admin`.
   - `ADMIN_NOTIFY_EMAIL` and `RESEND_API_KEY` (optional): get an email when someone submits picks for the first time.
4. Put your project URL and publishable key in `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.

Questions can be added and removed from the host panel. Categories appear in the order of their first question.

## Lantern Bay build (no server)

`lantern/site/` is a static build of this app for the Lantern Bay portfolio, served at `/projects/benito-bowl/`. It uses the same pages with an in-browser stand-in for Supabase (`src/demo/`), and has no accounts, no passwords and no server:

- **Start screen:** host a game, open an invite link, or try it with sample players.
- **Hosting:** the host's phone creates the game and shares a join link and QR code. Players can also pass that one phone around.
- **Joining:** each player's picks come back to the host as a "send to host" link.
- **Results:** the host grades the game and shares a results link with the standings, graded picks and badges.
- **Links:** game data travels compressed in the URL `#fragment`, never in a query string, and is validated when a link is opened. The leaderboard lives on the host's phone.
- **Host panel:** questions can be added, edited, reordered, deleted or imported from CSV, here and in the Supabase app.

```sh
npx vite build --config lantern/vite.demo.config.ts
```

The build output in `lantern/site/` is committed (`cover.png` there is kept). Rebuild it when the app changes. `lantern/site/demo/` only redirects old links.
