# Benito Bowl: plan

A mobile-first prop-pick party game. **No backend:** no Supabase, no database, no accounts. See README.md.

## Architecture
- Games are stored in the browser (localStorage) by `src/game/store.ts`, which the pages query.
- Phones exchange data through links whose payload sits in the URL #fragment (`src/game/linkCodec.ts`):
  join (host to players), picks (player to host), results (host to everyone).
- Hash routing (`HashRouter`) with a relative base, so the static build runs from any folder.
- The host is whoever created the game on that device. There are no passwords.

## Screens
- Start: host a game, open an invite, or try sample players
- Join (name + group), Betting slip, Leaderboard, Player picks
- Host dashboard (invite QR, collect picks, lock, results link) and Host panel (questions, answers, players)
- Fun facts and Learn Español side quests with badges

## Branding
- Deep navy background, golden sand highlights, glassmorphism cards, mobile-first
