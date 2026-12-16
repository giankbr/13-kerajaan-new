import type { GameState, Player, Territory } from "./types.js";
import { territoriesOwnedBy } from "./createGame.js";

export function incomeForTerritory(t: Territory, player?: Player): number {
  const gross = 20 + t.population * 0.18 + t.buildings.market * 16;
  const afterCorruption = gross * (1 - t.corruption / 100);
  let total = afterCorruption;
  if (player?.characterId === "nusa") total *= 1.2;
  if (player?.characterId === "maluku") total += 15;
  return Math.max(10, Math.floor(total));
}

/** Expected gold gain next time this player's turn starts */
export function estimateIncomePerTurn(state: GameState, playerId: string): number {
  const player = state.players.find((p) => p.id === playerId);
  return territoriesOwnedBy(state, playerId).reduce(
    (sum, id) => sum + incomeForTerritory(state.territories[id], player),
    0,
  );
}
