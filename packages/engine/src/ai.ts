import { armyStrength } from "./combat.js";
import { territoriesOwnedBy } from "./createGame.js";
import type { GameAction, GameState, TerritoryId } from "./types.js";
import { BUILD_COST, POLITICS_COST, UNIT_COST } from "./types.js";

/** Preview estimated attack vs defense power before committing an attack */
export function previewAttack(
  state: GameState,
  fromId: TerritoryId,
  toId: TerritoryId,
): { atkStrength: number; defStrength: number; odds: "high" | "even" | "low" } {
  const from = state.territories[fromId];
  const to = state.territories[toId];
  const atkPlayer = state.players.find((p) => p.id === from.ownerId);
  const defPlayer = state.players.find((p) => p.id === to.ownerId);

  const atk = armyStrength(from.army, {
    characterId: atkPlayer?.characterId,
    isAttacker: true,
    enemyPocong: to.army.pocong,
  });
  const def = armyStrength(to.army, {
    buildings: to.buildings,
    characterId: defPlayer?.characterId,
    isAttacker: false,
    enemyPocong: from.army.pocong,
    loyalty: to.loyalty,
  });

  const ratio = atk.strength / Math.max(def.strength, 0.01);
  const odds = ratio >= 1.2 ? "high" : ratio >= 0.9 ? "even" : "low";
  return {
    atkStrength: Math.round(atk.strength * 10) / 10,
    defStrength: Math.round(def.strength * 10) / 10,
    odds,
  };
}

export interface AiThreat {
  fromId: TerritoryId;
  toId: TerritoryId;
  attackerId: string;
  attackerName: string;
  targetName: string;
  odds: "high" | "even" | "low";
  score: number;
}

/**
 * Predict the most dangerous AI attack targeting the human player's lands
 * (Into the Breach–lite threat teaser).
 */
export function predictThreatAgainst(
  state: GameState,
  humanPlayerId: string,
): AiThreat | null {
  const humanLands = new Set(territoriesOwnedBy(state, humanPlayerId));
  if (humanLands.size === 0) return null;

  let best: AiThreat | null = null;

  for (const p of state.players) {
    if (p.id === humanPlayerId || !p.isAi) continue;
    for (const fromId of territoriesOwnedBy(state, p.id)) {
      const from = state.territories[fromId];
      for (const toId of from.neighbors) {
        if (!humanLands.has(toId)) continue;
        const preview = previewAttack(state, fromId, toId);
        if (preview.atkStrength < 6) continue;
        const score =
          preview.atkStrength -
          preview.defStrength +
          (preview.odds === "high" ? 20 : preview.odds === "even" ? 8 : 0);
        if (!best || score > best.score) {
          best = {
            fromId,
            toId,
            attackerId: p.id,
            attackerName: p.name,
            targetName: state.territories[toId].name,
            odds: preview.odds,
            score,
          };
        }
      }
    }
  }

  return best;
}

/** Best attack the active AI would take (used for threat + AI itself) */
export function bestAttackFor(
  state: GameState,
  playerId: string,
): { fromId: TerritoryId; toId: TerritoryId; score: number } | null {
  let bestAttack: { fromId: TerritoryId; toId: TerritoryId; score: number } | null =
    null;
  for (const fromId of territoriesOwnedBy(state, playerId)) {
    const from = state.territories[fromId];
    for (const toId of from.neighbors) {
      const to = state.territories[toId];
      if (to.ownerId === playerId) continue;
      const preview = previewAttack(state, fromId, toId);
      if (preview.atkStrength >= preview.defStrength * 1.15 && preview.atkStrength > 8) {
        const score =
          preview.atkStrength - preview.defStrength + (to.ownerId ? 15 : 5);
        if (!bestAttack || score > bestAttack.score) {
          bestAttack = { fromId, toId, score };
        }
      }
    }
  }
  return bestAttack;
}

/** Smart heuristic AI for rival Nusantara Kings */
export function chooseAiAction(state: GameState, playerId: string): GameAction {
  if (state.winnerId || state.activePlayerId !== playerId || state.ap <= 0) {
    return { type: "endTurn", playerId };
  }

  const owned = territoriesOwnedBy(state, playerId);
  if (owned.length === 0) return { type: "endTurn", playerId };

  // Keep the realm stable: unhappy lands revolt below 25 loyalty
  for (const id of owned) {
    const land = state.territories[id];
    if (land.loyalty < 32 && land.gold >= POLITICS_COST.helpPoor) {
      return { type: "politics", playerId, territoryId: id, kind: "helpPoor" };
    }
    if (land.corruption >= 35 && land.gold >= BUILD_COST.antiCorruption) {
      return { type: "build", playerId, territoryId: id, building: "antiCorruption" };
    }
  }

  const bestAttack = bestAttackFor(state, playerId);
  if (bestAttack) {
    return {
      type: "attack",
      playerId,
      fromId: bestAttack.fromId,
      toId: bestAttack.toId,
    };
  }

  const richest = [...owned].sort(
    (a, b) => state.territories[b].gold - state.territories[a].gold,
  )[0];
  const t = state.territories[richest];

  if (t.gold >= UNIT_COST.pocong + 30 && t.army.pocong < 2) {
    return { type: "special", playerId, territoryId: richest, unit: "pocong", amount: 1 };
  }
  if (t.gold >= UNIT_COST.fireArcher * 2 + 20) {
    return { type: "recruit", playerId, territoryId: richest, unit: "fireArcher", amount: 2 };
  }

  if (t.buildings.market === 0 && t.gold >= BUILD_COST.market + 20) {
    return { type: "build", playerId, territoryId: richest, building: "market" };
  }

  if (t.gold >= UNIT_COST.infantry * 3) {
    return { type: "recruit", playerId, territoryId: richest, unit: "infantry", amount: 3 };
  }

  return { type: "hunt", playerId, territoryId: richest };
}

/** Strongest owned island adjacent to `toId` with troops — where an attack would launch from */
export function bestStagingFor(
  state: GameState,
  playerId: string,
  toId: TerritoryId,
): TerritoryId | null {
  let best: TerritoryId | null = null;
  let bestPower = 0;
  for (const nid of state.territories[toId].neighbors) {
    const n = state.territories[nid];
    if (n.ownerId !== playerId) continue;
    const power = armyStrength(n.army, { isAttacker: true }).strength;
    if (power > bestPower) {
      bestPower = power;
      best = nid;
    }
  }
  return best;
}
