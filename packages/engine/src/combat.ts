import { emptyArmy } from "./map.js";
import type { Army, Buildings, TerritoryId } from "./types.js";
import { ALL_UNITS, UNIT_WEIGHT } from "./types.js";

export function totalTroops(army: Army): number {
  return ALL_UNITS.reduce((sum, u) => sum + army[u], 0);
}

export function armyStrength(
  army: Army,
  options?: {
    buildings?: Buildings;
    characterId?: TerritoryId;
    isAttacker?: boolean;
    enemyPocong?: number;
    loyalty?: number;
  },
): { strength: number; notes: string[] } {
  const notes: string[] = [];
  const char = options?.characterId;

  let base = 0;
  for (const u of ALL_UNITS) {
    let w = UNIT_WEIGHT[u];
    if (char === "madura" && (u === "infantry" || u === "cavalry")) w *= 1.2;
    if (char === "lombok" && (u === "archer" || u === "fireArcher")) w *= 1.2;
    if (char === "sumba" && u === "cavalry") w *= 1.2;
    if (char === "papua" && (u === "pocong" || u === "illusionist")) w *= 1.35;
    base += army[u] * w;
  }

  let mult = 1;

  // Cheerleader morale boost (up to +30%)
  if (army.cheerleader > 0) {
    const boost = Math.min(0.3, army.cheerleader * 0.08);
    mult += boost;
    notes.push(`Penyemangat +${Math.round(boost * 100)}% moral`);
  }

  // Illusionist tactical confusion (+10% per illusionist up to +25%)
  if (army.illusionist > 0) {
    const boost = Math.min(0.25, army.illusionist * 0.07);
    mult += boost;
    notes.push(`Ahli Ilusi +${Math.round(boost * 100)}%`);
  }

  // Wall bonus for defender
  if (options?.buildings && options.buildings.wall > 0 && !options.isAttacker) {
    const perLevel = char === "batak" ? 0.24 : 0.12;
    const wallBonus = options.buildings.wall * perLevel;
    mult += wallBonus;
    notes.push(`Tembok Lv${options.buildings.wall} +${Math.round(wallBonus * 100)}%`);
  }

  // Character attack/defense passives
  if (char === "merapi" && options?.isAttacker) {
    mult += 0.15;
    notes.push("Lahar Membara +15%");
  }
  if (char === "sunda" && !options?.isAttacker) {
    mult += 0.15;
    notes.push("Taktik Rimba +15%");
  }

  // Enemy Pocong terrorizes defender/attacker!
  if (options?.enemyPocong && options.enemyPocong > 0) {
    const terror = Math.min(0.25, options.enemyPocong * 0.06);
    mult = Math.max(0.5, mult - terror);
    notes.push(`Teror Pocong -${Math.round(terror * 100)}%`);
  }

  // Low loyalty penalty
  if (options?.loyalty !== undefined && options.loyalty < 40) {
    mult *= 0.85;
    notes.push("Loyalitas rendah -15%");
  }

  return { strength: base * mult, notes };
}

/** Apply proportional losses; scarecrows absorb first hits! */
export function applyCasualties(
  army: Army,
  lossRatio: number,
): { remaining: Army; lost: Army } {
  const clamp = Math.min(1, Math.max(0, lossRatio));
  const lost = emptyArmy();
  const remaining = { ...army };

  // Scarecrows soak up to 25% of incoming lossRatio
  let effectiveRatio = clamp;
  if (remaining.scarecrow > 0 && clamp < 1) {
    const soaked = Math.min(remaining.scarecrow, Math.ceil(remaining.scarecrow * 0.6));
    lost.scarecrow = soaked;
    remaining.scarecrow -= soaked;
    effectiveRatio = Math.max(0.05, clamp * 0.78);
  }

  for (const u of ALL_UNITS) {
    if (u === "scarecrow" && lost.scarecrow > 0) continue;
    const lose = Math.floor(remaining[u] * effectiveRatio);
    lost[u] = lose;
    remaining[u] = remaining[u] - lose;
  }
  return { remaining, lost };
}

export interface BattleResult {
  atkStrength: number;
  defStrength: number;
  captured: boolean;
  atkRemaining: Army;
  defRemaining: Army;
  atkLoss: Army;
  defLoss: Army;
  highlights: string[];
}

export function resolveBattle(
  attacker: Army,
  defender: Army,
  defBuildings: Buildings,
  opts?: {
    atkChar?: TerritoryId;
    defChar?: TerritoryId;
    defLoyalty?: number;
  },
): BattleResult {
  const atkEval = armyStrength(attacker, {
    characterId: opts?.atkChar,
    isAttacker: true,
    enemyPocong: defender.pocong,
  });
  const defEval = armyStrength(defender, {
    buildings: defBuildings,
    characterId: opts?.defChar,
    isAttacker: false,
    enemyPocong: attacker.pocong,
    loyalty: opts?.defLoyalty,
  });

  const highlights = [...atkEval.notes, ...defEval.notes];
  const atkStrength = atkEval.strength;
  const defStrength = defEval.strength;

  if (atkStrength <= 0 && defStrength <= 0) {
    return {
      atkStrength: 0,
      defStrength: 0,
      captured: false,
      atkRemaining: { ...attacker },
      defRemaining: { ...defender },
      atkLoss: emptyArmy(),
      defLoss: emptyArmy(),
      highlights,
    };
  }

  if (totalTroops(defender) === 0) {
    const { remaining, lost } = applyCasualties(attacker, 0.04);
    return {
      atkStrength,
      defStrength: 0,
      captured: true,
      atkRemaining: remaining,
      defRemaining: emptyArmy(),
      atkLoss: lost,
      defLoss: emptyArmy(),
      highlights: ["Wilayah kosong langsung ditaklukkan!"],
    };
  }

  const ratio = atkStrength / Math.max(defStrength, 0.01);
  let captured = false;
  let atkLossRatio: number;
  let defLossRatio: number;

  if (ratio >= 1.25) {
    captured = true;
    atkLossRatio = 0.14 + Math.min(0.2, (defStrength / atkStrength) * 0.2);
    defLossRatio = 1;
  } else if (ratio >= 1) {
    captured = true;
    atkLossRatio = 0.34;
    defLossRatio = 1;
  } else if (ratio >= 0.75) {
    captured = false;
    atkLossRatio = 0.44;
    defLossRatio = 0.42;
  } else {
    captured = false;
    atkLossRatio = 0.54;
    defLossRatio = 0.22;
  }

  const atk = applyCasualties(attacker, atkLossRatio);
  const def = applyCasualties(defender, defLossRatio);

  if (captured && totalTroops(def.remaining) > 0) {
    const wipe = applyCasualties(def.remaining, 1);
    for (const u of ALL_UNITS) {
      def.lost[u] += wipe.lost[u];
    }
    def.remaining = emptyArmy();
  }

  return {
    atkStrength,
    defStrength,
    captured,
    atkRemaining: atk.remaining,
    defRemaining: def.remaining,
    atkLoss: atk.lost,
    defLoss: def.lost,
    highlights,
  };
}
