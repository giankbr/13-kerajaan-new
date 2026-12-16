import { territoriesOwnedBy } from "./createGame.js";
import type { GameEvent, GameState, KingdomEventKind, Territory } from "./types.js";

/** Deterministic PRNG (mulberry32) stored in state so online + hotseat stay in sync */
export function nextRandom(state: GameState): number {
  if (typeof state.rngSeed !== "number") state.rngSeed = state.turn * 9973 + 1;
  let t = (state.rngSeed = (state.rngSeed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function pick<T>(state: GameState, items: T[]): T {
  return items[Math.floor(nextRandom(state) * items.length)];
}

const REBEL_THRESHOLD = 25;
const NEUTRAL_GARRISON_CAP = 12;

function push(
  events: GameEvent[],
  playerId: string | null,
  t: Territory,
  kind: KingdomEventKind,
  good: boolean,
  summary: string,
): void {
  events.push({ type: "kingdomEvent", playerId, territoryId: t.id, kind, good, summary });
}

/** Corruption creeps, loyalty drifts, unhappy lands may revolt. Runs at the owner's turn start. */
function upkeep(state: GameState, playerId: string, events: GameEvent[]): void {
  const owned = territoriesOwnedBy(state, playerId);
  const sprawl = owned.length > 4 ? 1 : 0;

  for (const id of owned) {
    const t = state.territories[id];
    t.corruption = Math.min(60, t.corruption + 1 + sprawl);
    if (t.corruption >= 30) t.loyalty = Math.max(0, t.loyalty - 3);
    else if (t.loyalty < 60) t.loyalty = Math.min(100, t.loyalty + 1);
  }

  for (const id of owned) {
    const t = state.territories[id];
    if (t.loyalty >= REBEL_THRESHOLD) continue;
    const chance = (REBEL_THRESHOLD - t.loyalty) * 0.03 + 0.1;
    if (nextRandom(state) >= chance) continue;

    const stillOwned = territoriesOwnedBy(state, playerId).length;
    if (stillOwned <= 1) {
      const lost = Math.floor(t.gold * 0.3);
      t.gold -= lost;
      t.loyalty = Math.min(100, t.loyalty + 10);
      push(events, playerId, t, "riot", false, `Kerusuhan di ${t.name}! Istana dijarah −${lost}g`);
      continue;
    }

    for (const u of Object.keys(t.army) as Array<keyof Territory["army"]>) {
      t.army[u] = Math.floor(t.army[u] / 2);
    }
    t.army.infantry += 6;
    t.ownerId = null;
    t.training = null;
    t.loyalty = 55;
    t.corruption = Math.max(10, t.corruption - 15);
    push(
      events,
      playerId,
      t,
      "rebellion",
      false,
      `Pemberontakan! ${t.name} memisahkan diri — setengah pasukan membelot`,
    );
  }
}

/** One random fortune or disaster for the active player's realm (~35%/turn) */
function randomEvent(state: GameState, playerId: string, events: GameEvent[]): void {
  const owned = territoriesOwnedBy(state, playerId);
  if (owned.length === 0 || nextRandom(state) >= 0.35) return;
  const t = state.territories[pick(state, owned)];
  const kind = pick<KingdomEventKind>(state, [
    "harvest",
    "harvest",
    "festival",
    "hero",
    "plague",
    "earthquake",
    "pirates",
  ]);

  switch (kind) {
    case "harvest": {
      const gold = 30 + Math.floor(t.population * 0.1);
      t.gold += gold;
      t.population += 12;
      push(events, playerId, t, kind, true, `Panen raya di ${t.name}! +${gold}g, +12 rakyat`);
      break;
    }
    case "festival":
      t.loyalty = Math.min(100, t.loyalty + 10);
      push(events, playerId, t, kind, true, `Festival rakyat di ${t.name}: loyalitas +10`);
      break;
    case "hero":
      t.army.infantry += 3;
      push(events, playerId, t, kind, true, `Pendekar lokal bergabung di ${t.name}: +3 infantri`);
      break;
    case "plague": {
      const lost = Math.floor(t.population * 0.15);
      t.population -= lost;
      t.loyalty = Math.max(0, t.loyalty - 5);
      push(events, playerId, t, kind, false, `Wabah melanda ${t.name}: −${lost} rakyat, loyalitas −5`);
      break;
    }
    case "earthquake": {
      const built = (["market", "barracks", "wall"] as const).filter((b) => t.buildings[b] > 0);
      if (built.length) {
        const b = pick(state, [...built]);
        t.buildings[b] -= 1;
        const label = b === "market" ? "Pasar" : b === "barracks" ? "Barak" : "Tembok";
        push(events, playerId, t, kind, false, `Gempa di ${t.name}! ${label} rusak (−1 level)`);
      } else {
        const lost = Math.min(t.gold, 25);
        t.gold -= lost;
        push(events, playerId, t, kind, false, `Gempa di ${t.name}! Perbaikan −${lost}g`);
      }
      break;
    }
    case "pirates": {
      if (t.buildings.wall > 0) {
        push(events, playerId, t, kind, true, `Bajak laut menyerbu ${t.name} — tembok menahan mereka!`);
      } else {
        const lost = Math.floor(t.gold * 0.25);
        t.gold -= lost;
        push(events, playerId, t, kind, false, `Bajak laut menjarah ${t.name}: −${lost}g (bangun tembok!)`);
      }
      break;
    }
    default:
      break;
  }
}

/** Unclaimed lands slowly arm themselves so the map never goes stale. Once per round. */
export function growNeutrals(state: GameState): void {
  for (const t of Object.values(state.territories)) {
    if (t.ownerId) continue;
    if (t.army.infantry < NEUTRAL_GARRISON_CAP) t.army.infantry += 1;
    t.gold += 5;
  }
}

/** Turn-start realm simulation for the player whose turn just began */
export function runTurnStart(state: GameState, playerId: string, events: GameEvent[]): void {
  upkeep(state, playerId, events);
  randomEvent(state, playerId, events);
}
