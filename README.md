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

## Showcase demo

`lantern/` holds a static, offline demo of the app for a portfolio. It is built from this code with an in-memory stand-in for Supabase and fictional sample players:

```sh
npx vite build --config lantern/vite.demo.config.ts
```

The output in `lantern/site/demo/` is committed. Rebuild it when the app changes.
