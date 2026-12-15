import { CHARACTERS } from "./characters.js";
import { ALL_TERRITORY_IDS, createTerritory } from "./map.js";
import type { GameConfig, GameState, Player, TerritoryId } from "./types.js";

export function createGame(config: GameConfig): GameState {
  if (config.players.length < 2 || config.players.length > 13) {
    throw new Error("Need 2–13 players");
  }

  const usedHomes = new Set<TerritoryId>();
  const players: Player[] = config.players.map((p, i) => {
    let charId: TerritoryId =
      p.characterId && !usedHomes.has(p.characterId)
        ? p.characterId
        : ALL_TERRITORY_IDS.find((id) => !usedHomes.has(id)) ?? ALL_TERRITORY_IDS[i];
    usedHomes.add(charId);
    const profile = CHARACTERS[charId];
    return {
      id: p.id,
      name: p.name.trim() || profile.kingName,
      color: p.color || profile.color,
      characterId: charId,
      avatarDataUrl: p.avatarDataUrl,
      ready: true,
    };
  });

  const territories = {} as GameState["territories"];
  for (const id of ALL_TERRITORY_IDS) {
    const owner = players.find((p) => p.characterId === id) ?? null;
    territories[id] = createTerritory(id, owner?.id ?? null, Boolean(owner));
  }

  const first = players[0];
  return {
    turn: 1,
    activePlayerId: first.id,
    players,
    territories,
    winnerId: null,
    actionTaken: false,
    log: [{ type: "turnStart", playerId: first.id, turn: 1 }],
  };
}

export function territoriesOwnedBy(state: GameState, playerId: string): TerritoryId[] {
  return ALL_TERRITORY_IDS.filter((id) => state.territories[id].ownerId === playerId);
}

export function checkWinner(state: GameState): string | null {
  const owners = new Set(
    ALL_TERRITORY_IDS.map((id) => state.territories[id].ownerId).filter(Boolean),
  );
  if (owners.size === 1) {
    return [...owners][0] as string;
  }
  return null;
}
