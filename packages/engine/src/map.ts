import { CHARACTERS } from "./characters.js";
import type { Army, Buildings, Territory, TerritoryId } from "./types.js";

export const TERRITORY_META: Record<
  TerritoryId,
  { name: string; neighbors: TerritoryId[] }
> = {
  nusa: { name: "Nusa Dwipa", neighbors: ["merapi", "sunda", "madura"] },
  merapi: { name: "Merapi", neighbors: ["nusa", "sunda", "minang"] },
  sunda: { name: "Sunda", neighbors: ["nusa", "merapi", "madura", "bali"] },
  madura: { name: "Madura", neighbors: ["nusa", "sunda", "bali", "lombok"] },
  bali: { name: "Bali", neighbors: ["sunda", "madura", "lombok", "sumba"] },
  lombok: { name: "Lombok", neighbors: ["madura", "bali", "sumba", "bugis"] },
  sumba: { name: "Sumba", neighbors: ["bali", "lombok", "maluku"] },
  minang: { name: "Minang", neighbors: ["merapi", "batak", "dayak"] },
  batak: { name: "Batak", neighbors: ["minang", "dayak"] },
  bugis: { name: "Bugis", neighbors: ["lombok", "dayak", "maluku"] },
  dayak: { name: "Dayak", neighbors: ["minang", "batak", "bugis", "maluku"] },
  maluku: { name: "Maluku", neighbors: ["sumba", "bugis", "dayak", "papua"] },
  papua: { name: "Papua", neighbors: ["maluku"] },
};

export const ALL_TERRITORY_IDS = Object.keys(TERRITORY_META) as TerritoryId[];

export const PLAYER_COLORS = ALL_TERRITORY_IDS.map((id) => CHARACTERS[id].color);

export function emptyArmy(): Army {
  return {
    infantry: 0,
    cavalry: 0,
    archer: 0,
    fireArcher: 0,
    illusionist: 0,
    cheerleader: 0,
    pocong: 0,
    scarecrow: 0,
  };
}

export function emptyBuildings(): Buildings {
  return { market: 0, barracks: 0, wall: 0 };
}

export function createTerritory(
  id: TerritoryId,
  ownerId: string | null,
  starter = false,
): Territory {
  const meta = TERRITORY_META[id];
  return {
    id,
    name: meta.name,
    ownerId,
    gold: starter ? 140 : 40,
    population: starter ? 150 : 65,
    loyalty: starter ? 82 : 55,
    corruption: starter ? 12 : 18,
    army: starter
      ? {
          infantry: 14,
          cavalry: 4,
          archer: 6,
          fireArcher: 2,
          illusionist: 0,
          cheerleader: 1,
          pocong: 1,
          scarecrow: 2,
        }
      : {
          infantry: 5,
          cavalry: 1,
          archer: 2,
          fireArcher: 0,
          illusionist: 0,
          cheerleader: 0,
          pocong: 0,
          scarecrow: 1,
        },
    buildings: emptyBuildings(),
    training: null,
    neighbors: [...meta.neighbors],
  };
}
