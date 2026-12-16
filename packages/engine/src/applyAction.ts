import { resolveBattle, totalTroops } from "./combat.js";
import { checkWinner, territoriesOwnedBy } from "./createGame.js";
import { growNeutrals, runTurnStart } from "./dynamics.js";
import { incomeForTerritory } from "./economy.js";
import { emptyArmy } from "./map.js";
import type {
  ApplyResult,
  GameAction,
  GameEvent,
  GameState,
  Player,
  Territory,
  UnitType,
} from "./types.js";
import {
  ALL_UNITS,
  BUILD_COST,
  MAX_BONUS_AP,
  MAX_BUILDING_LEVEL,
  MAX_REWARD_GOLD,
  POLITICS_COST,
  UNIT_COST,
} from "./types.js";

function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

function getPlayer(state: GameState, id: string | null): Player | undefined {
  if (!id) return undefined;
  return state.players.find((p) => p.id === id);
}

function assertActive(state: GameState, playerId: string): string | null {
  if (state.winnerId) return "Game sudah selesai";
  if (state.activePlayerId !== playerId) return "Bukan giliranmu";
  return null;
}

function ownedTerritory(
  state: GameState,
  playerId: string,
  territoryId: Territory["id"],
): Territory | string {
  const t = state.territories[territoryId];
  if (!t) return "Wilayah tidak ditemukan";
  if (t.ownerId !== playerId) return "Kamu tidak menguasai wilayah itu";
  return t;
}

function incomeFor(t: Territory, player?: Player): number {
  return incomeForTerritory(t, player);
}

function processTraining(t: Territory, events: GameEvent[]): void {
  if (!t.training) return;
  const { unit, amount } = t.training;
  t.army[unit] += amount;
  events.push({ type: "trainComplete", territoryId: t.id, unit, amount });
  t.training = null;
}

function advanceTurn(state: GameState, events: GameEvent[]): void {
  const order = state.players.map((p) => p.id);
  const idx = order.indexOf(state.activePlayerId);
  let nextIdx = (idx + 1) % order.length;
  let wrapped = false;

  for (let i = 0; i < order.length; i++) {
    const candidate = order[nextIdx];
    if (territoriesOwnedBy(state, candidate).length > 0) break;
    nextIdx = (nextIdx + 1) % order.length;
    if (nextIdx === 0) wrapped = true;
  }

  if (nextIdx <= idx || (idx === order.length - 1 && nextIdx === 0)) {
    wrapped = true;
  }
  if (wrapped || nextIdx === 0) {
    state.turn += 1;
    growNeutrals(state);
  }

  state.activePlayerId = order[nextIdx];
  const activePlayer = getPlayer(state, state.activePlayerId);
  state.ap = (state.maxAp ?? 2) + (activePlayer?.bonusAp ?? 0);
  state.actionTaken = false;

  let goldGain = 0;
  for (const id of territoriesOwnedBy(state, state.activePlayerId)) {
    const t = state.territories[id];
    processTraining(t, events);
    const gain = incomeFor(t, activePlayer);
    t.gold += gain;
    t.population += Math.floor(2 + t.loyalty * 0.04);
    goldGain += gain;
  }
  events.push({ type: "income", playerId: state.activePlayerId, gold: goldGain });
  runTurnStart(state, state.activePlayerId, events);
  events.push({ type: "turnStart", playerId: state.activePlayerId, turn: state.turn });
}

export function applyAction(state: GameState, action: GameAction): ApplyResult {
  const next = cloneState(state);
  const events: GameEvent[] = [];

  const turnErr = assertActive(next, action.playerId);
  if (turnErr) return { state, events: [], error: turnErr };

  const actor = getPlayer(next, action.playerId);

  function spendAp(): string | null {
    if (next.ap <= 0) return "Aksi habis — klik Akhiri Turn";
    next.ap -= 1;
    next.actionTaken = next.ap <= 0;
    return null;
  }

  switch (action.type) {
    case "recruit":
    case "special": {
      if (next.ap <= 0) return { state, events: [], error: "Aksi habis — klik Akhiri Turn" };
      const tOrErr = ownedTerritory(next, action.playerId, action.territoryId);
      if (typeof tOrErr === "string") return { state, events: [], error: tOrErr };
      const t = tOrErr;
      if (action.amount < 1) return { state, events: [], error: "Jumlah tidak valid" };

      const bugisBonus = actor?.characterId === "bugis" ? 4 : 0;
      const maxRecruit =
        action.type === "special"
          ? 4 + t.buildings.barracks * 2 + Math.floor(bugisBonus / 2)
          : 10 + t.buildings.barracks * 4 + bugisBonus;
      if (action.amount > maxRecruit) {
        return { state, events: [], error: `Maks rekrut ${maxRecruit}` };
      }

      const discount =
        action.type === "special" && actor?.characterId === "bali" ? 0.75 : 1;
      const cost = Math.floor(UNIT_COST[action.unit] * action.amount * discount);
      if (t.gold < cost) return { state, events: [], error: "Emas tidak cukup" };

      t.gold -= cost;
      t.army[action.unit] += action.amount;
      spendAp();
      events.push({
        type: "recruit",
        playerId: action.playerId,
        territoryId: action.territoryId,
        unit: action.unit,
        amount: action.amount,
        cost,
      });
      break;
    }

    case "train": {
      if (next.ap <= 0) return { state, events: [], error: "Aksi habis — klik Akhiri Turn" };
      const tOrErr = ownedTerritory(next, action.playerId, action.territoryId);
      if (typeof tOrErr === "string") return { state, events: [], error: tOrErr };
      const t = tOrErr;
      if (t.training) return { state, events: [], error: "Sedang ada latihan berjalan" };
      if (action.amount < 1) return { state, events: [], error: "Jumlah tidak valid" };
      if (t.army[action.unit] < action.amount) {
        return { state, events: [], error: "Pasukan tidak cukup untuk dilatih" };
      }
      const cost = Math.floor(UNIT_COST[action.unit] * 0.35 * action.amount);
      if (t.gold < cost) return { state, events: [], error: "Emas tidak cukup" };

      t.gold -= cost;
      t.army[action.unit] -= action.amount;
      const bonus = Math.max(1, Math.floor(action.amount * 0.3));
      t.training = { unit: action.unit, amount: action.amount + bonus };
      spendAp();
      events.push({
        type: "train",
        playerId: action.playerId,
        territoryId: action.territoryId,
        unit: action.unit,
        amount: action.amount,
      });
      break;
    }

    case "build": {
      if (next.ap <= 0) return { state, events: [], error: "Aksi habis — klik Akhiri Turn" };
      const tOrErr = ownedTerritory(next, action.playerId, action.territoryId);
      if (typeof tOrErr === "string") return { state, events: [], error: tOrErr };
      const t = tOrErr;

      if (action.building === "antiCorruption") {
        const cost = BUILD_COST.antiCorruption;
        if (t.gold < cost) return { state, events: [], error: "Emas tidak cukup" };
        t.gold -= cost;
        t.corruption = Math.max(0, t.corruption - 10);
        t.loyalty = Math.min(100, t.loyalty + 8);
        spendAp();
        events.push({
          type: "build",
          playerId: action.playerId,
          territoryId: action.territoryId,
          building: "antiCorruption",
          level: t.corruption,
        });
        break;
      }

      const level = t.buildings[action.building];
      if (level >= MAX_BUILDING_LEVEL) return { state, events: [], error: "Sudah level maksimal" };
      const cost = BUILD_COST[action.building] * (level + 1);
      if (t.gold < cost) return { state, events: [], error: "Emas tidak cukup" };
      t.gold -= cost;
      t.buildings[action.building] = level + 1;
      spendAp();
      events.push({
        type: "build",
        playerId: action.playerId,
        territoryId: action.territoryId,
        building: action.building,
        level: level + 1,
      });
      break;
    }

    case "politics": {
      if (next.ap <= 0) return { state, events: [], error: "Aksi habis — klik Akhiri Turn" };
      const tOrErr = ownedTerritory(next, action.playerId, action.territoryId);
      if (typeof tOrErr === "string") return { state, events: [], error: tOrErr };
      const t = tOrErr;

      const isMinang = actor?.characterId === "minang";
      const isDayak = actor?.characterId === "dayak";
      const cost = Math.floor(POLITICS_COST[action.kind] * (isMinang ? 0.75 : 1));
      if (t.gold < cost) return { state, events: [], error: "Emas tidak cukup" };

      if (action.kind === "helpPoor") {
        t.gold -= cost;
        const boost = isMinang ? 18 : 12;
        t.loyalty = Math.min(100, t.loyalty + boost);
        t.population += isMinang ? 28 : 20;
        spendAp();
        events.push({
          type: "politics",
          playerId: action.playerId,
          territoryId: t.id,
          kind: "helpPoor",
          summary: `Bantu rakyat ${t.name}: loyalitas +${boost}, rakyat +${isMinang ? 28 : 20}`,
        });
        break;
      }

      if (!action.targetId) return { state, events: [], error: "Pilih wilayah target" };
      const target = next.territories[action.targetId];
      if (!target) return { state, events: [], error: "Target tidak ditemukan" };
      if (target.ownerId === action.playerId) {
        return { state, events: [], error: "Target harus wilayah lain" };
      }

      t.gold -= cost;
      spendAp();

      if (action.kind === "gossip") {
        const drop = isMinang ? 24 : 16;
        target.loyalty = Math.max(5, target.loyalty - drop);
        events.push({
          type: "politics",
          playerId: action.playerId,
          territoryId: t.id,
          kind: "gossip",
          targetId: target.id,
          summary: `Gosip menyebar di ${target.name}! Loyalitas -${drop}`,
        });
      } else if (action.kind === "sabotage") {
        const mult = isDayak ? 2 : 1;
        const stolen = Math.min(target.gold, 25 * mult);
        target.gold -= stolen;
        t.gold += Math.floor(stolen * 0.6);
        if (target.buildings.wall > 0) target.buildings.wall -= 1;
        events.push({
          type: "politics",
          playerId: action.playerId,
          territoryId: t.id,
          kind: "sabotage",
          targetId: target.id,
          summary: `Sabotase di ${target.name}! Emas -${stolen}${target.buildings.wall >= 0 ? " & tembok rusak" : ""}`,
        });
      } else if (action.kind === "gift") {
        const weaken = isMinang ? 3 : 2;
        const desert = Math.min(target.army.infantry, weaken);
        target.army.infantry -= desert;
        events.push({
          type: "politics",
          playerId: action.playerId,
          territoryId: t.id,
          kind: "gift",
          targetId: target.id,
          summary: `Hadiah mewah ke ${target.name}: ${desert} penjaga lengah`,
        });
      } else if (action.kind === "bribe") {
        const lured = Math.min(target.army.infantry, isMinang ? 5 : 3);
        target.army.infantry -= lured;
        t.army.infantry += lured;
        events.push({
          type: "politics",
          playerId: action.playerId,
          territoryId: t.id,
          kind: "bribe",
          targetId: target.id,
          summary: `Rekrut pengkhianat dari ${target.name}: +${lured} infantri`,
        });
      }
      break;
    }

    case "hunt": {
      if (next.ap <= 0) return { state, events: [], error: "Aksi habis — klik Akhiri Turn" };
      const tOrErr = ownedTerritory(next, action.playerId, action.territoryId);
      if (typeof tOrErr === "string") return { state, events: [], error: tOrErr };
      const t = tOrErr;

      const mult =
        actor?.characterId === "dayak" ? 2 : actor?.characterId === "sunda" ? 1.5 : 1;
      const roll = (next.turn * 7 + t.population) % 3;
      const gold = Math.floor((roll === 0 ? 45 : roll === 1 ? 30 : 60) * mult);
      const pop = Math.floor((roll === 1 ? 18 : 8) * mult);
      const flavor =
        roll === 0
          ? "Menemukan peti kuno di rimba"
          : roll === 1
            ? "Berhasil buru banteng hutan — pesta rakyat"
            : "Menemukan tambang emas tersembunyi";

      t.gold += gold;
      t.population += pop;
      spendAp();
      events.push({
        type: "hunt",
        playerId: action.playerId,
        territoryId: t.id,
        gold,
        pop,
        summary: `${flavor}! +${gold}g, +${pop} rakyat`,
      });
      break;
    }

    case "move": {
      if (next.ap <= 0) return { state, events: [], error: "Aksi habis — klik Akhiri Turn" };
      const fromOrErr = ownedTerritory(next, action.playerId, action.fromId);
      if (typeof fromOrErr === "string") return { state, events: [], error: fromOrErr };
      const toOrErr = ownedTerritory(next, action.playerId, action.toId);
      if (typeof toOrErr === "string") return { state, events: [], error: toOrErr };
      const from = fromOrErr;
      const to = toOrErr;
      if (!from.neighbors.includes(to.id)) {
        return { state, events: [], error: "Wilayah tidak bertetangga" };
      }
      const moved = totalTroops(from.army);
      if (moved < 1) return { state, events: [], error: "Tidak ada pasukan" };
      for (const u of ALL_UNITS) {
        to.army[u] += from.army[u];
        from.army[u] = 0;
      }
      spendAp();
      events.push({
        type: "move",
        playerId: action.playerId,
        fromId: from.id,
        toId: to.id,
        troops: moved,
      });
      break;
    }

    case "attack": {
      if (next.ap <= 0) return { state, events: [], error: "Aksi habis — klik Akhiri Turn" };
      const fromOrErr = ownedTerritory(next, action.playerId, action.fromId);
      if (typeof fromOrErr === "string") return { state, events: [], error: fromOrErr };
      const from = fromOrErr;
      const to = next.territories[action.toId];
      if (!to) return { state, events: [], error: "Target tidak ditemukan" };
      if (!from.neighbors.includes(action.toId)) {
        return { state, events: [], error: "Bukan wilayah tetangga" };
      }
      if (to.ownerId === action.playerId) {
        return { state, events: [], error: "Tidak bisa menyerang wilayah sendiri" };
      }
      if (totalTroops(from.army) < 1) {
        return { state, events: [], error: "Tidak ada pasukan untuk menyerang" };
      }

      const prevDefenderId = to.ownerId;
      const defPlayer = getPlayer(next, prevDefenderId);
      const attacking = { ...from.army };
      from.army = emptyArmy();

      const battle = resolveBattle(attacking, to.army, to.buildings, {
        atkChar: actor?.characterId,
        defChar: defPlayer?.characterId,
        defLoyalty: to.loyalty,
      });
      from.army = battle.atkRemaining;

      if (battle.captured) {
        to.ownerId = action.playerId;
        to.army = { ...battle.atkRemaining };
        from.army = emptyArmy();
        to.loyalty = 45;
      } else {
        to.army = battle.defRemaining;
      }

      spendAp();
      events.push({
        type: "battle",
        playerId: action.playerId,
        defenderId: prevDefenderId,
        fromId: action.fromId,
        toId: action.toId,
        atkStrength: Math.round(battle.atkStrength * 10) / 10,
        defStrength: Math.round(battle.defStrength * 10) / 10,
        captured: battle.captured,
        atkLoss: battle.atkLoss,
        defLoss: battle.defLoss,
        highlights: battle.highlights,
      });

      const winner = checkWinner(next);
      if (winner) {
        next.winnerId = winner;
        events.push({ type: "victory", playerId: winner });
      }
      break;
    }

    case "reward": {
      const tOrErr = ownedTerritory(next, action.playerId, action.territoryId);
      if (typeof tOrErr === "string") return { state, events: [], error: tOrErr };
      const gold = Math.max(0, Math.min(MAX_REWARD_GOLD, Math.floor(action.gold)));
      tOrErr.gold += gold;
      const reason = action.reason.slice(0, 80);
      events.push({
        type: "reward",
        playerId: action.playerId,
        territoryId: tOrErr.id,
        gold,
        reason,
      });
      break;
    }

    case "boon": {
      if (!actor) return { state, events: [], error: "Raja tidak ditemukan" };
      const current = actor.bonusAp ?? 0;
      if (current >= MAX_BONUS_AP) return { state, events: [], error: "Titah sudah maksimal" };
      actor.bonusAp = current + 1;
      next.ap += 1;
      next.actionTaken = false;
      events.push({ type: "boon", playerId: action.playerId, bonusAp: actor.bonusAp });
      break;
    }

    case "endTurn": {
      if (next.winnerId) return { state, events: [], error: "Game sudah selesai" };
      advanceTurn(next, events);
      break;
    }

    default:
      return { state, events: [], error: "Aksi tidak dikenal" };
  }

  next.log = [...next.log, ...events].slice(-80);
  return { state: next, events };
}

export function canRecruit(t: Territory, unit: UnitType, amount: number): boolean {
  const max = 10 + t.buildings.barracks * 4;
  return amount >= 1 && amount <= max && t.gold >= UNIT_COST[unit] * amount;
}
