# 13 Kerajaan

Modern hybrid rebuild of the classic Indonesian turn-based strategy game — hot-seat + online rooms.

Inspired by David Setiabudi / Divine Kids. New code, art, and mechanics (not an official port).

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

Goal: control all 13 territories to become Emperor.
