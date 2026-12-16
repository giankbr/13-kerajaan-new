import {
  ALL_TERRITORY_IDS,
  CHARACTERS,
  UNIT_LABEL,
  applyAction,
  chooseAiAction,
  createGame,
  estimateIncomePerTurn,
  predictThreatAgainst,
  type AiThreat,
  type GameAction,
  type GameEvent,
  type GameState,
  type SessionMode,
  type TerritoryId,
} from "@13k/engine";
import { create } from "zustand";
import { sfx } from "../lib/sfx";
import { useHeroCustom } from "../world/heroCustom";
import type { NetClient } from "../transport/net";

const SAVE_KEY = "13k-save-v2";
const MODE_KEY = "13k-save-mode";

type EventListener = (events: GameEvent[], state: GameState, actorId: string) => void;
const eventListeners = new Set<EventListener>();
/** Lets the adventure layer react to engine events (XP for conquests, builds…) */
export function subscribeGameEvents(fn: EventListener): () => void {
  eventListeners.add(fn);
  return () => eventListeners.delete(fn);
}

export function savedMode(): PlayMode {
  try {
    return (localStorage.getItem(MODE_KEY) as PlayMode) ?? "hotseat";
  } catch {
    return "hotseat";
  }
}

function saveMode(mode: PlayMode) {
  try {
    if (mode) localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* ignore */
  }
}
const GUIDE_KEY = "13k-guide-done";

export type Screen =
  | "home"
  | "setup-hotseat"
  | "setup-online"
  | "lobby"
  | "game"
  | "pass"
  | "victory"
  | "about"
  | "king-select"
  | "world";

export type PlayMode = "hotseat" | "online" | "adventure" | null;

/** Guided first-turn steps (Polytopia-style embed learning) */
export type GuideStep = "select" | "recruit" | "attack" | "end" | "done";

export interface SeatDraft {
  name: string;
  characterId: TerritoryId;
  avatarDataUrl?: string;
  isAi?: boolean;
}

type BattleEvent = Extract<GameEvent, { type: "battle" }>;

interface AttackFx {
  fromId: TerritoryId;
  toId: TerritoryId;
  id: number;
}

export interface IslandPopup {
  territoryId: TerritoryId;
  text: string;
  id: number;
}

export interface ToastItem {
  id: number;
  text: string;
}

function saveLocal(state: GameState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

export function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem("13k-save-v1");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    const humanAlive = parsed?.players?.some(
      (p) => !p.isAi && Object.values(parsed.territories ?? {}).some((t) => t.ownerId === p.id),
    );
    if (parsed && parsed.territories && parsed.players && !parsed.winnerId && humanAlive) {
      if (!parsed.sessionMode) parsed.sessionMode = "epic";
      if (!parsed.winTarget) parsed.winTarget = 13;
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function clearSavedGame() {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem("13k-save-v1");
  } catch {
    /* ignore */
  }
}

function guideDone(): boolean {
  try {
    return localStorage.getItem(GUIDE_KEY) === "1";
  } catch {
    return false;
  }
}

function markGuideDone() {
  try {
    localStorage.setItem(GUIDE_KEY, "1");
  } catch {
    /* ignore */
  }
}

function popupFromEvents(events: GameEvent[]): IslandPopup | null {
  const id = Date.now();
  for (const e of events) {
    if (e.type === "recruit") {
      return { territoryId: e.territoryId, text: `+${e.amount} ${UNIT_LABEL[e.unit]}`, id };
    }
    if (e.type === "hunt") {
      return { territoryId: e.territoryId, text: `+${e.gold}g · +${e.pop} rakyat`, id };
    }
    if (e.type === "build") {
      return {
        territoryId: e.territoryId,
        text:
          e.building === "antiCorruption"
            ? "Koruptor Diberantas!"
            : `${e.building} Lv${e.level}`,
        id,
      };
    }
    if (e.type === "politics") {
      return { territoryId: e.targetId ?? e.territoryId, text: e.summary, id };
    }
    if (e.type === "kingdomEvent") {
      return { territoryId: e.territoryId, text: e.summary, id };
    }
    if (e.type === "battle") {
      return {
        territoryId: e.toId,
        text: e.captured ? "TAKLUK!" : "BERTAHAN!",
        id,
      };
    }
  }
  return null;
}

function advanceGuide(
  step: GuideStep,
  action: GameAction,
): GuideStep {
  if (step === "done") return "done";
  if (step === "select" && (action.type === "recruit" || action.type === "special")) {
    return "attack";
  }
  if (step === "recruit" && (action.type === "recruit" || action.type === "special")) {
    return "attack";
  }
  if (step === "attack" && action.type === "attack") return "end";
  if (step === "end" && action.type === "endTurn") {
    markGuideDone();
    return "done";
  }
  if (action.type === "endTurn") {
    markGuideDone();
    return "done";
  }
  return step;
}

interface GameStore {
  screen: Screen;
  mode: PlayMode;
  sessionMode: SessionMode;
  localPlayerId: string | null;
  state: GameState | null;
  undoStack: GameState[];
  lastEvents: GameEvent[];
  lastError: string | null;
  lastBattle: BattleEvent | null;
  attackFx: AttackFx | null;
  islandPopup: IslandPopup | null;
  toasts: ToastItem[];
  threat: AiThreat | null;
  guideStep: GuideStep;
  selectedTerritory: TerritoryId | null;
  attackFrom: TerritoryId | null;
  moveFrom: TerritoryId | null;
  seats: SeatDraft[];
  roomCode: string | null;
  net: NetClient | null;
  lobbySeats: Array<{ id: string; name: string; ready: boolean; color: string }>;
  capturedFlash: TerritoryId | null;
  showPass: boolean;
  aiThinking: boolean;

  setScreen: (s: Screen) => void;
  setSessionMode: (m: SessionMode) => void;
  setSeats: (n: number) => void;
  updateSeat: (i: number, patch: Partial<SeatDraft>) => void;
  startHotseat: () => void;
  startAdventure: (heroId: TerritoryId, rivals: number) => void;
  resumeSaved: () => void;
  selectTerritory: (id: TerritoryId | null) => void;
  setAttackFrom: (id: TerritoryId | null) => void;
  setMoveFrom: (id: TerritoryId | null) => void;
  dismissBattle: () => void;
  skipGuide: () => void;
  undo: () => void;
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
  { name: CHARACTERS.nusa.kingName, characterId: "nusa", isAi: false },
  { name: CHARACTERS.merapi.kingName, characterId: "merapi", isAi: true },
  { name: CHARACTERS.bali.kingName, characterId: "bali", isAi: true },
];

export const useGameStore = create<GameStore>((set, get) => {
  function refreshThreat(state: GameState | null, humanId: string | null) {
    if (!state || !humanId) return null;
    return predictThreatAgainst(state, humanId);
  }

  function pushToast(text: string) {
    const item = { id: Date.now() + Math.random(), text };
    set({ toasts: [...get().toasts, item].slice(-5) });
    setTimeout(() => {
      set({ toasts: get().toasts.filter((t) => t.id !== item.id) });
    }, 4200);
  }

  function scheduleAiIfNeeded() {
    const { mode, state } = get();
    if ((mode !== "hotseat" && mode !== "adventure") || !state || state.winnerId) return;
    const active = state.players.find((p) => p.id === state.activePlayerId);
    if (!active?.isAi) {
      set({ aiThinking: false });
      return;
    }

    set({ aiThinking: true });
    setTimeout(() => {
      const cur = get().state;
      if (!cur || cur.winnerId || cur.activePlayerId !== active.id) {
        set({ aiThinking: false });
        return;
      }
      const action = chooseAiAction(cur, active.id);
      get().dispatch(action);
    }, 620);
  }

  return {
    screen: "home",
    mode: null,
    sessionMode: "quick",
    localPlayerId: null,
    state: null,
    undoStack: [],
    lastEvents: [],
    lastError: null,
    lastBattle: null,
    attackFx: null,
    islandPopup: null,
    toasts: [],
    threat: null,
    guideStep: "done",
    selectedTerritory: null,
    attackFrom: null,
    moveFrom: null,
    seats: defaultSeats(),
    roomCode: null,
    net: null,
    lobbySeats: [],
    capturedFlash: null,
    showPass: false,
    aiThinking: false,

    setScreen: (screen) => {
      sfx.click();
      set({ screen });
    },

    setSessionMode: (sessionMode) => set({ sessionMode }),

    setSeats: (n) => {
      const clamped = Math.min(13, Math.max(2, n));
      const current = get().seats;
      const seats = Array.from({ length: clamped }, (_, i) => {
        if (current[i]) return current[i];
        const charId = ALL_TERRITORY_IDS[i % ALL_TERRITORY_IDS.length];
        return {
          name: CHARACTERS[charId].kingName,
          characterId: charId,
          isAi: i > 0,
        };
      });
      set({ seats });
    },

    updateSeat: (i, patch) => {
      const seats = [...get().seats];
      seats[i] = { ...seats[i], ...patch };
      set({ seats });
    },

    startAdventure: (heroId, rivals) => {
      sfx.drum();
      const sessionMode = get().sessionMode;
      // Rivals: nearest-flavoured spread of other kingdoms
      const others = ALL_TERRITORY_IDS.filter((id) => id !== heroId);
      const step = others.length / rivals;
      const rivalIds = Array.from({ length: rivals }, (_, i) => others[Math.floor(i * step + step / 2)]);
      const fixed = createGame({
        sessionMode,
        players: [heroId, ...rivalIds].map((cid, i) => ({
          id: `p${i + 1}`,
          name: (i === 0 && useHeroCustom.getState().custom.name?.trim()) || CHARACTERS[cid].kingName,
          color: CHARACTERS[cid].color,
          characterId: cid,
          isAi: i > 0,
        })),
      });
      saveLocal(fixed);
      saveMode("adventure");
      set({
        mode: "adventure",
        localPlayerId: "p1",
        state: fixed,
        undoStack: [],
        screen: "world",
        lastEvents: [],
        selectedTerritory: heroId,
        attackFrom: null,
        moveFrom: null,
        lastBattle: null,
        showPass: false,
        lastError: null,
        guideStep: "done",
        threat: refreshThreat(fixed, "p1"),
        toasts: [],
      });
    },

    startHotseat: () => {
      sfx.drum();
      const seats = get().seats;
      const sessionMode = get().sessionMode;
      const fixed = createGame({
        sessionMode,
        players: seats.map((s, i) => ({
          id: `p${i + 1}`,
          name: s.name.trim() || CHARACTERS[s.characterId].kingName,
          color: CHARACTERS[s.characterId].color,
          characterId: s.characterId,
          avatarDataUrl: s.avatarDataUrl,
          isAi: Boolean(s.isAi),
        })),
      });
      saveLocal(fixed);
      saveMode("hotseat");
      const firstHome = fixed.players[0].characterId;
      const humanId = fixed.players.find((p) => !p.isAi)?.id ?? fixed.activePlayerId;
      set({
        mode: "hotseat",
        localPlayerId: humanId,
        state: fixed,
        undoStack: [],
        screen: "game",
        lastEvents: fixed.log.slice(-6),
        selectedTerritory: firstHome,
        attackFrom: null,
        moveFrom: null,
        lastBattle: null,
        showPass: false,
        lastError: null,
        guideStep: guideDone() ? "done" : "select",
        threat: refreshThreat(fixed, humanId),
        toasts: [],
      });
      if (!guideDone()) {
        pushToast("Panduan: klik pulau milikmu di peta 3D");
      }
      scheduleAiIfNeeded();
    },

    resumeSaved: () => {
      const saved = loadSavedGame();
      if (!saved) return;
      sfx.click();
      const humanId =
        saved.players.find((p) => !p.isAi)?.id ?? saved.activePlayerId;
      const active = saved.players.find((p) => p.id === saved.activePlayerId);
      const adventure = savedMode() === "adventure";
      set({
        mode: adventure ? "adventure" : "hotseat",
        localPlayerId: humanId,
        state: saved,
        undoStack: [],
        screen: adventure ? "world" : "game",
        lastEvents: saved.log.slice(-6),
        selectedTerritory: active?.characterId ?? null,
        showPass: false,
        lastError: null,
        guideStep: "done",
        threat: refreshThreat(saved, humanId),
        sessionMode: saved.sessionMode ?? "epic",
      });
      scheduleAiIfNeeded();
    },

    selectTerritory: (id) => {
      sfx.click();
      const { guideStep, state, localPlayerId } = get();
      let nextGuide = guideStep;
      if (guideStep === "select" && id && state && localPlayerId) {
        const t = state.territories[id];
        if (t.ownerId === localPlayerId) {
          nextGuide = "recruit";
          pushToast("Bagus: rekrut Infantri dari kartu di bawah");
        }
      }
      set({ selectedTerritory: id, guideStep: nextGuide });
    },

    setAttackFrom: (id) => set({ attackFrom: id, moveFrom: null }),
    setMoveFrom: (id) => set({ moveFrom: id, attackFrom: null }),
    dismissBattle: () => set({ lastBattle: null }),

    skipGuide: () => {
      markGuideDone();
      set({ guideStep: "done" });
      pushToast("Panduan dilewati — tekan ? kalau butuh lagi");
    },

    undo: () => {
      const { undoStack, state, localPlayerId } = get();
      if (!undoStack.length || !state) return;
      const prev = undoStack[undoStack.length - 1];
      // Only undo within same player's turn
      if (prev.activePlayerId !== state.activePlayerId) return;
      sfx.click();
      const nextStack = undoStack.slice(0, -1);
      saveLocal(prev);
      set({
        state: prev,
        undoStack: nextStack,
        lastError: null,
        attackFrom: null,
        moveFrom: null,
        threat: refreshThreat(prev, localPlayerId),
      });
      pushToast("Aksi dibatalkan");
    },

    dispatch: (action) => {
      const { mode, state, net, localPlayerId, undoStack, guideStep } = get();
      if (!state) return;

      if (mode === "online" && net) {
        net.sendAction(action);
        return;
      }

      const actor = state.players.find((p) => p.id === action.playerId);
      const snapshot =
        !actor?.isAi && action.type !== "endTurn"
          ? structuredClone(state)
          : null;

      const result = applyAction(state, action);
      if (result.error) {
        set({ lastError: result.error });
        return;
      }

      const battle =
        result.events.find((e): e is BattleEvent => e.type === "battle") ?? null;
      const capturedFlash = battle?.captured ? battle.toId : null;
      const isEndTurn = action.type === "endTurn";
      const won = Boolean(result.state.winnerId);
      const nextPlayer = result.state.players.find(
        (p) => p.id === result.state.activePlayerId,
      );
      const humanCount = result.state.players.filter((p) => !p.isAi).length;
      const needPass =
        isEndTurn &&
        !won &&
        mode === "hotseat" &&
        !nextPlayer?.isAi &&
        humanCount > 1;

      if (won) clearSavedGame();
      else saveLocal(result.state);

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
      const islandPopup = popupFromEvents(result.events);

      const defender = battle?.defenderId
        ? state.players.find((p) => p.id === battle.defenderId)
        : null;
      const showBattleModal = Boolean(
        battle && (!actor?.isAi || (defender && !defender.isAi)),
      );

      let nextUndo = undoStack;
      if (snapshot) {
        nextUndo = [...undoStack, snapshot].slice(-8);
      }
      if (isEndTurn) {
        nextUndo = [];
      }

      const nextGuide = advanceGuide(guideStep, action);
      if (guideStep === "recruit" && nextGuide === "attack") {
        pushToast("Bagus: klik pulau tetangga musuh/netral → Serang");
      } else if (guideStep === "attack" && nextGuide === "end") {
        pushToast("Bagus: klik Akhiri Turn (atau aksi ke-2 dulu)");
      }

      // Event feed toasts for AI / income
      for (const e of result.events) {
        if (e.type === "income" && actor?.isAi === false) {
          pushToast(`Pendapatan +${e.gold}g`);
        }
        if (e.type === "battle" && actor?.isAi) {
          pushToast(
            e.captured
              ? `${actor.name} menaklukkan ${result.state.territories[e.toId].name}!`
              : `${actor.name} menyerang ${result.state.territories[e.toId].name}`,
          );
        }
        if (e.type === "kingdomEvent") {
          const owner = result.state.players.find((p) => p.id === e.playerId);
          if (!owner?.isAi || e.kind === "rebellion") {
            pushToast(owner?.isAi ? `${owner.name}: ${e.summary}` : e.summary);
          }
        }
        if (e.type === "victory") {
          pushToast("Kaisar baru naik tahta!");
        }
      }

      const humanId =
        result.state.players.find((p) => !p.isAi)?.id ?? localPlayerId;

      for (const fn of eventListeners) fn(result.events, result.state, action.playerId);

      set({
        state: result.state,
        undoStack: nextUndo,
        lastEvents: [...get().lastEvents, ...result.events].slice(-12),
        lastError: null,
        lastBattle: showBattleModal ? battle : get().lastBattle,
        attackFx,
        islandPopup,
        attackFrom: null,
        moveFrom: null,
        capturedFlash,
        showPass: needPass,
        screen: won ? "victory" : get().screen,
        guideStep: nextGuide,
        threat: refreshThreat(result.state, humanId),
        localPlayerId:
          mode === "hotseat" && !nextPlayer?.isAi
            ? result.state.activePlayerId
            : humanId,
      });

      if (attackFx) {
        setTimeout(() => {
          if (get().attackFx?.id === attackFx.id) set({ attackFx: null });
        }, 900);
      }
      if (islandPopup) {
        setTimeout(() => {
          if (get().islandPopup?.id === islandPopup.id) set({ islandPopup: null });
        }, 1600);
      }
      if (capturedFlash) {
        setTimeout(() => {
          if (get().capturedFlash === capturedFlash) set({ capturedFlash: null });
        }, 1500);
      }

      scheduleAiIfNeeded();
    },

    acknowledgePass: () => {
      sfx.click();
      const { state } = get();
      const active = state?.players.find((p) => p.id === state.activePlayerId);
      set({
        showPass: false,
        localPlayerId: state?.activePlayerId ?? null,
        selectedTerritory: active?.characterId ?? null,
        undoStack: [],
      });
    },

    setNet: (net) => set({ net, mode: net ? "online" : get().mode }),

    applyRemoteState: (state, events = []) => {
      const battle =
        events.find((e): e is BattleEvent => e.type === "battle") ?? null;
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
        undoStack: [],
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
        undoStack: [],
        lastEvents: [],
        lastError: null,
        lastBattle: null,
        attackFx: null,
        islandPopup: null,
        toasts: [],
        threat: null,
        guideStep: "done",
        selectedTerritory: null,
        attackFrom: null,
        moveFrom: null,
        seats: defaultSeats(),
        roomCode: null,
        net: null,
        lobbySeats: [],
        capturedFlash: null,
        showPass: false,
        aiThinking: false,
      });
    },
  };
});

export { estimateIncomePerTurn };
