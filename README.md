# Benito Bowl

A mobile-first prop-pick game for game-day parties. The host creates a game and shares an invite link or QR code. Everyone makes their picks on their own phone (or passes one phone around), the host locks picks at kickoff and taps the right answers as the game goes, and a live leaderboard settles the bragging rights.

Built with React, TypeScript, Tailwind and shadcn/ui. **There is no server, no database and no accounts.** Games are saved in the browser (localStorage), and data moves between phones inside links:

| Link | From → to | Carries |
|---|---|---|
| `#/j/…` join | host → players | the game: questions, groups, kickoff time |
| `#/p/…` picks | player → host | game id, name, group, picks, badges |
| `#/r/…` results | host → everyone | answer key, standings, everyone's picks |

Link data is compact JSON, deflate-compressed and base64url-encoded, and it lives only in the URL `#fragment`, which browsers never send to a server. Everything read from a link is validated and capped. The trade-off is that the leaderboard lives on the host's phone, and players see the standings when the host sends a results link.

## Features

- Start screen: host a game, open an invite, or try it with sample players
- Groups (suggested by the host or created by players) and an optional time when picks close
- Host panel: lock picks; add, edit, reorder, delete or import questions from CSV; set answers with instant re-grading; remove players
- Leaderboard by group or everyone, and each player's graded picks
- Halftime side quests: Bad Bunny fun facts and lyric flashcards, with badges next to your name

## Development

```sh
npm i
npm run dev
npm run build   # static output in dist/, works from any folder
```

The app's data layer is `src/game/store.ts`, and the link format is in `src/game/linkCodec.ts`.

## Lantern Bay build

`lantern/site/` is the same app built for the Lantern Bay portfolio, served at `/projects/benito-bowl/` under the generic name **Kickoff Picks**. All party-specific content lives in `src/content/party.ts`; the Lantern build swaps in `src/content/lantern.ts` instead. That file has fictional teams, a generic question set, general football trivia and "learn the lingo" cards, and the poster art is original. Nothing from the original party ships there.

```sh
npx vite build --config lantern/vite.config.ts
```

The output is committed (`cover.png` there is kept; `lantern/tools/` renders it). Rebuild it when the app changes. `lantern/site/demo/` only redirects old links.
