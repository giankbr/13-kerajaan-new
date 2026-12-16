export type RegularUnitType = "infantry" | "cavalry" | "archer" | "fireArcher";
export type SpecialUnitType = "illusionist" | "cheerleader" | "pocong" | "scarecrow";
export type UnitType = RegularUnitType | SpecialUnitType;

export type BuildingType = "market" | "barracks" | "wall";
export type PoliticsType = "helpPoor" | "gossip" | "sabotage" | "gift" | "bribe";

export type TerritoryId =
  | "nusa"
  | "merapi"
  | "sunda"
  | "madura"
  | "bali"
  | "lombok"
  | "sumba"
  | "minang"
  | "batak"
  | "bugis"
  | "dayak"
  | "maluku"
  | "papua";

export interface Army {
  infantry: number;
  cavalry: number;
  archer: number;
  fireArcher: number;
  illusionist: number;
  cheerleader: number;
  pocong: number;
  scarecrow: number;
}

export interface Buildings {
  market: number;
  barracks: number;
  wall: number;
}

export interface TrainingQueue {
  unit: UnitType;
  amount: number;
}

export interface Territory {
  id: TerritoryId;
  name: string;
  ownerId: string | null;
  gold: number;
  population: number;
  loyalty: number;
  corruption: number;
  army: Army;
  buildings: Buildings;
  training: TrainingQueue | null;
  neighbors: TerritoryId[];
}

export interface Player {
  id: string;
  name: string;
  color: string;
  characterId: TerritoryId;
  avatarDataUrl?: string;
  isAi?: boolean;
  ready: boolean;
  /** Extra actions per day earned by the king (RPG level-ups) */
  bonusAp?: number;
}

export type SessionMode = "quick" | "epic";

export interface GameConfig {
  players: Array<{
    id: string;
    name: string;
    color: string;
    characterId?: TerritoryId;
    avatarDataUrl?: string;
    isAi?: boolean;
  }>;
  /** quick = win at 7 territories (~15–25 min); epic = own all 13 */
  sessionMode?: SessionMode;
  seed?: number;
}

export interface GameState {
  turn: number;
  activePlayerId: string;
  players: Player[];
  territories: Record<TerritoryId, Territory>;
  winnerId: string | null;
  actionTaken: boolean;
  ap: number;
  maxAp: number;
  sessionMode: SessionMode;
  /** Territories needed to win (7 quick / 13 epic) */
  winTarget: number;
  /** PRNG state for kingdom events (deterministic across clients) */
  rngSeed?: number;
  log: GameEvent[];
}

export type GameAction =
  | { type: "recruit"; playerId: string; territoryId: TerritoryId; unit: RegularUnitType; amount: number }
  | { type: "special"; playerId: string; territoryId: TerritoryId; unit: SpecialUnitType; amount: number }
  | { type: "train"; playerId: string; territoryId: TerritoryId; unit: UnitType; amount: number }
  | { type: "build"; playerId: string; territoryId: TerritoryId; building: BuildingType | "antiCorruption" }
  | {
      type: "politics";
      playerId: string;
      territoryId: TerritoryId;
      kind: PoliticsType;
      targetId?: TerritoryId;
    }
  | { type: "hunt"; playerId: string; territoryId: TerritoryId }
  | { type: "move"; playerId: string; fromId: TerritoryId; toId: TerritoryId }
  | { type: "attack"; playerId: string; fromId: TerritoryId; toId: TerritoryId }
  | { type: "reward"; playerId: string; territoryId: TerritoryId; gold: number; reason: string }
  | { type: "boon"; playerId: string }
  | { type: "endTurn"; playerId: string };

export type GameEvent =
  | { type: "turnStart"; playerId: string; turn: number }
  | { type: "recruit"; playerId: string; territoryId: TerritoryId; unit: UnitType; amount: number; cost: number }
  | { type: "train"; playerId: string; territoryId: TerritoryId; unit: UnitType; amount: number }
  | { type: "trainComplete"; territoryId: TerritoryId; unit: UnitType; amount: number }
  | {
      type: "build";
      playerId: string;
      territoryId: TerritoryId;
      building: BuildingType | "antiCorruption";
      level: number;
    }
  | {
      type: "politics";
      playerId: string;
      territoryId: TerritoryId;
      kind: PoliticsType;
      targetId?: TerritoryId;
      summary: string;
    }
  | { type: "hunt"; playerId: string; territoryId: TerritoryId; gold: number; pop: number; summary: string }
  | { type: "move"; playerId: string; fromId: TerritoryId; toId: TerritoryId; troops: number }
  | {
      type: "battle";
      playerId: string;
      defenderId: string | null;
      fromId: TerritoryId;
      toId: TerritoryId;
      atkStrength: number;
      defStrength: number;
      captured: boolean;
      atkLoss: Army;
      defLoss: Army;
      highlights: string[];
    }
  | { type: "income"; playerId: string; gold: number }
  | { type: "reward"; playerId: string; territoryId: TerritoryId; gold: number; reason: string }
  | { type: "boon"; playerId: string; bonusAp: number }
  | {
      type: "kingdomEvent";
      playerId: string | null;
      territoryId: TerritoryId;
      kind: KingdomEventKind;
      good: boolean;
      summary: string;
    }
  | { type: "victory"; playerId: string };

export type KingdomEventKind =
  | "harvest"
  | "festival"
  | "hero"
  | "plague"
  | "earthquake"
  | "pirates"
  | "rebellion"
  | "riot";

export interface ApplyResult {
  state: GameState;
  events: GameEvent[];
  error?: string;
}

export const ALL_UNITS: UnitType[] = [
  "infantry",
  "cavalry",
  "archer",
  "fireArcher",
  "illusionist",
  "cheerleader",
  "pocong",
  "scarecrow",
];

export const REGULAR_UNITS: RegularUnitType[] = [
  "infantry",
  "cavalry",
  "archer",
  "fireArcher",
];

export const SPECIAL_UNITS: SpecialUnitType[] = [
  "illusionist",
  "cheerleader",
  "pocong",
  "scarecrow",
];

export const UNIT_WEIGHT: Record<UnitType, number> = {
  infantry: 1.0,
  cavalry: 1.6,
  archer: 1.3,
  fireArcher: 2.0,
  illusionist: 2.4,
  cheerleader: 0.6,
  pocong: 2.2,
  scarecrow: 0.3,
};

export const UNIT_COST: Record<UnitType, number> = {
  infantry: 10,
  cavalry: 18,
  archer: 14,
  fireArcher: 24,
  illusionist: 36,
  cheerleader: 26,
  pocong: 32,
  scarecrow: 8,
};

export const UNIT_LABEL: Record<UnitType, string> = {
  infantry: "Infantri",
  cavalry: "Kavaleri",
  archer: "Pemanah",
  fireArcher: "Pemanah Api",
  illusionist: "Ahli Ilusi",
  cheerleader: "Penyemangat",
  pocong: "Pocong",
  scarecrow: "Orang-orangan",
};

export const BUILD_COST: Record<BuildingType | "antiCorruption", number> = {
  market: 40,
  barracks: 50,
  wall: 60,
  antiCorruption: 35,
};

export const POLITICS_COST: Record<PoliticsType, number> = {
  helpPoor: 30,
  gossip: 25,
  sabotage: 45,
  gift: 35,
  bribe: 50,
};

export const MAX_BUILDING_LEVEL = 3;
/** Caps for exploration rewards so a client can never mint unlimited gold */
export const MAX_REWARD_GOLD = 200;
export const MAX_BONUS_AP = 3;
