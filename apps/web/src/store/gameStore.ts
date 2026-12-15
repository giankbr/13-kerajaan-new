import {
  ALL_TERRITORY_IDS,
  CHARACTERS,
  applyAction,
  createGame,
  type GameAction,
  type GameEvent,
  type GameState,
  type TerritoryId,
} from "@13k/engine";
import { create } from "zustand";
import { sfx } from "../lib/sfx";
import type { NetClient } from "../transport/net";

export type Screen =
  | "home"
  | "setup-hotseat"
  | "setup-online"
  | "lobby"
  | "game"
  | "pass"
  | "victory"
  | "about";

export type PlayMode = "hotseat" | "online" | null;

export interface SeatDraft {
  name: string;
  characterId: TerritoryId;
  avatarDataUrl?: string;
}

type BattleEvent = Extract<GameEvent, { type: "battle" }>;

interface AttackFx {
  fromId: TerritoryId;
  toId: TerritoryId;
  id: number;
}

interface GameStore {
  screen: Screen;
  mode: PlayMode;
  localPlayerId: string | null;
  state: GameState | null;
  lastEvents: GameEvent[];
  lastError: string | null;
  lastBattle: BattleEvent | null;
  attackFx: AttackFx | null;
  selectedTerritory: TerritoryId | null;
  attackFrom: TerritoryId | null;
  moveFrom: TerritoryId | null;
  seats: SeatDraft[];
  roomCode: string | null;
  net: NetClient | null;
  lobbySeats: Array<{ id: string; name: string; ready: boolean; color: string }>;
  capturedFlash: TerritoryId | null;
  showPass: boolean;

  setScreen: (s: Screen) => void;
  setSeats: (n: number) => void;
  updateSeat: (i: number, patch: Partial<SeatDraft>) => void;
  startHotseat: () => void;
  selectTerritory: (id: TerritoryId | null) => void;
  setAttackFrom: (id: TerritoryId | null) => void;
  setMoveFrom: (id: TerritoryId | null) => void;
  dismissBattle: () => void;
  dispatch: (action: GameAction) => void;
  acknowledgePass: () => void;
  setNet: (net: NetClient | null) => void;
  applyRemoteState: (state: GameState, events?: GameEvent[]) => void;
  setLobby: (
    code: string,
    seats: Array<{ id: string; name: string; ready: boolean; color: string }>,
    localId: string,
  ) => void;
  setRoomCode: (code: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

const defaultSeats = (): SeatDraft[] => [
  { name: CHARACTERS.nusa.kingName, characterId: "nusa" },
  { name: CHARACTERS.merapi.kingName, characterId: "merapi" },
];

export const useGameStore = create<GameStore>((set, get) => ({
  screen: "home",
  mode: null,
  localPlayerId: null,
  state: null,
  lastEvents: [],
  lastError: null,
  lastBattle: null,
  attackFx: null,
  selectedTerritory: null,
  attackFrom: null,
  moveFrom: null,
  seats: defaultSeats(),
  roomCode: null,
  net: null,
  lobbySeats: [],
  capturedFlash: null,
  showPass: false,

  setScreen: (screen) => {
    sfx.click();
    set({ screen });
  },

  setSeats: (n) => {
    const clamped = Math.min(13, Math.max(2, n));
    const current = get().seats;
    const seats = Array.from({ length: clamped }, (_, i) => {
      if (current[i]) return current[i];
      const charId = ALL_TERRITORY_IDS[i % ALL_TERRITORY_IDS.length];
      return { name: CHARACTERS[charId].kingName, characterId: charId };
    });
    set({ seats });
  },

  updateSeat: (i, patch) => {
    const seats = [...get().seats];
    seats[i] = { ...seats[i], ...patch };
    set({ seats });
  },

  startHotseat: () => {
    sfx.drum();
    const seats = get().seats;
    const state = createGame({
      players: seats.map((s, i) => ({
        id: `p${i + 1}`,
        name: s.name.trim() || CHARACTERS[s.characterId].kingName,
        color: CHARACTERS[s.characterId].color,
        characterId: s.characterId,
        avatarDataUrl: s.avatarDataUrl,
      })),
    });
    const firstHome = state.players[0].characterId;
    set({
      mode: "hotseat",
      localPlayerId: state.activePlayerId,
      state,
      screen: "game",
      lastEvents: state.log.slice(-6),
      selectedTerritory: firstHome,
      attackFrom: null,
      moveFrom: null,
      lastBattle: null,
      showPass: false,
      lastError: null,
    });
  },

  selectTerritory: (id) => {
    sfx.click();
    set({ selectedTerritory: id });
  },

  setAttackFrom: (id) => set({ attackFrom: id, moveFrom: null }),
  setMoveFrom: (id) => set({ moveFrom: id, attackFrom: null }),
  dismissBattle: () => set({ lastBattle: null }),

  dispatch: (action) => {
    const { mode, state, net, localPlayerId } = get();
    if (!state) return;

    if (mode === "online" && net) {
      net.sendAction(action);
      return;
    }

    const result = applyAction(state, action);
    if (result.error) {
      set({ lastError: result.error });
      return;
    }

    const battle = result.events.find((e): e is BattleEvent => e.type === "battle") ?? null;
    const capturedFlash = battle?.captured ? battle.toId : null;
    const isEndTurn = action.type === "endTurn";
    const won = Boolean(result.state.winnerId);

    if (battle) {
      sfx.battle(battle.captured);
    } else if (action.type === "endTurn") {
      sfx.turn();
    } else {
      sfx.coin();
    }

    const attackFx = battle
      ? { fromId: battle.fromId, toId: battle.toId, id: Date.now() }
      : null;

    set({
      state: result.state,
      lastEvents: [...get().lastEvents, ...result.events].slice(-12),
      lastError: null,
      lastBattle: battle,
      attackFx,
      attackFrom: null,
      moveFrom: null,
      capturedFlash,
      showPass: isEndTurn && !won && mode === "hotseat",
      screen: won ? "victory" : get().screen,
      localPlayerId:
        mode === "hotseat" ? result.state.activePlayerId : localPlayerId,
    });

    if (attackFx) {
      setTimeout(() => {
        if (get().attackFx?.id === attackFx.id) set({ attackFx: null });
      }, 900);
    }

    if (capturedFlash) {
      setTimeout(() => {
        if (get().capturedFlash === capturedFlash) set({ capturedFlash: null });
      }, 1500);
    }
  },

  acknowledgePass: () => {
    sfx.click();
    const { state } = get();
    const active = state?.players.find((p) => p.id === state.activePlayerId);
    set({
      showPass: false,
      localPlayerId: state?.activePlayerId ?? null,
      selectedTerritory: active?.characterId ?? null,
    });
  },

  setNet: (net) => set({ net, mode: net ? "online" : get().mode }),

  applyRemoteState: (state, events = []) => {
    const battle = events.find((e): e is BattleEvent => e.type === "battle") ?? null;
    const capturedFlash = battle?.captured ? battle.toId : null;
    const won = Boolean(state.winnerId);
    if (battle) sfx.battle(battle.captured);

    set({
      state,
      lastEvents: events.length
        ? [...get().lastEvents, ...events].slice(-12)
        : get().lastEvents,
      lastBattle: battle ?? get().lastBattle,
      lastError: null,
      screen: won ? "victory" : "game",
      capturedFlash,
      attackFrom: null,
      moveFrom: null,
    });
    if (capturedFlash) {
      setTimeout(() => {
        if (get().capturedFlash === capturedFlash) set({ capturedFlash: null });
      }, 1500);
    }
  },

  setLobby: (code, seats, localId) =>
    set({
      mode: "online",
      roomCode: code,
      lobbySeats: seats,
      localPlayerId: localId,
      screen: "lobby",
    }),

  setRoomCode: (code) => set({ roomCode: code }),

  clearError: () => set({ lastError: null }),

  reset: () => {
    get().net?.disconnect();
    set({
      screen: "home",
      mode: null,
      localPlayerId: null,
      state: null,
      lastEvents: [],
      lastError: null,
      lastBattle: null,
      attackFx: null,
      selectedTerritory: null,
      attackFrom: null,
      moveFrom: null,
      seats: defaultSeats(),
      roomCode: null,
      net: null,
      lobbySeats: [],
      capturedFlash: null,
      showPass: false,
    });
  },
}));
