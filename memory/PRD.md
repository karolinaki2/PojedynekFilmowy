# Pojedynek Filmowy – PRD

## Original problem
"Zbuduj aplikację mobilną" + uploaded spec (sprawozdanie gry): mobile app that helps friends choose a movie, with gamification (swipe cards, minigames, points, ranking). Original spec targeted Unity/C#; built in Expo (React Native) + FastAPI + MongoDB.

## User choices
- Built-in list of 40 famous movies (no external API, stylised generated posters)
- Minigames like air hockey (cymbergaj) to earn points; the app automatically picks the winner's film
- No login: two players on one phone (split screen, top half rotated 180°)

## Architecture
- Frontend: Expo Router, screens: index (menu), swipe, my-films, history, duel/setup, duel/play, duel/result. Games in src/games (AirHockey, Reflex, TapRace, QuizDuel). Liked films stored locally (src/utils/storage). Duel state in DuelProvider context.
- Backend: FastAPI /api/duels (POST/GET), /api/leaderboard (aggregated wins/points per name), Mongo collection `duels`.

## Implemented (2026-06)
- Swipe cards (drag or buttons), liked list, reset deck
- 2-player duel: names + film pick, 4 minigames (Cymbergaj 60s/5 goals, Refleks 3 rounds, Wyścig tapania 8s, Quiz 5 questions), scoring, winner film reveal (tie → higher rated film), auto-save to history
- Ranking + history tabs
- Fixes after testing: web tap delay, input lock between screens, play-screen guard, Polish plurals, backend validation, scoring balance

## Backlog
- P1: Online rooms with code/link (multi-device, from original spec)
- P1: Poster guessing minigame, clue-based minigame
- P2: Group swipe voting (common matches), choosing which games to play, real posters via TMDB
