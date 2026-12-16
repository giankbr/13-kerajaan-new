# Dwipantara

Open-world strategy adventure across the Nusantara archipelago: explore as a king, talk to your people, find treasure, and unite the islands.

Inspired by classic 2000s Indonesian strategy games. All code, art, and mechanics are original; not affiliated with any existing game.

## Stack

- `packages/engine` — pure TypeScript game rules
- `apps/web` — Vite + React + Tailwind
- `apps/server` — Node HTTP + WebSocket rooms

## Develop

```bash
pnpm install
pnpm dev
```

- Web: http://localhost:5173  
- Server: http://localhost:8787  

Or separately: `pnpm dev:web` / `pnpm dev:server`

## Test

```bash
pnpm test
```

## Play

1. **Hot-seat** — 2–13 players, one device, pass after each turn  
2. **Online** — create/join 6-char room, ready up, host starts  

Goal: unite 7 (Quick) or all 13 (Epic) islands under your banner.

3. **Adventure** (default) — walk the world in third person; one in-game day = one strategy turn.
