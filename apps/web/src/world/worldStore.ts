import {
  CHARACTERS,
  territoriesOwnedBy,
  type GameState,
  type TerritoryId,
} from "@13k/engine";
import { create } from "zustand";
import { sfx } from "../lib/sfx";
import { subscribeGameEvents, useGameStore } from "../store/gameStore";
import type { NpcSpawn } from "./worldLayout";
import { ISLANDS } from "./worldLayout";

/** Real seconds in one in-game day (= one strategy turn) */
export const DAY_SECONDS = 150;

/* ------------------------------------------------------------------ */
/* Live player transform — mutated every frame, read by HUD via rAF    */
/* ------------------------------------------------------------------ */

export const player = {
  x: 0,
  z: 0,
  y: 0,
  rot: 0,
  island: null as TerritoryId | null,
  onBoat: false,
};

export function placePlayerAtHome(home: TerritoryId) {
  const s = ISLANDS[home];
  player.x = s.gate[0];
  player.z = s.gate[1] + 2.5;
  player.rot = 0;
  player.island = home;
}

/* ------------------------------------------------------------------ */
/* RPG progress                                                        */
/* ------------------------------------------------------------------ */

export interface RpgState {
  level: number;
  xp: number;
  chests: string[];
  talked: string[];
  visited: TerritoryId[];
  conquests: number;
  builds: number;
  claimed: string[];
}

const RPG_KEY = "13k-rpg-v1";

function freshRpg(): RpgState {
  return { level: 1, xp: 0, chests: [], talked: [], visited: [], conquests: 0, builds: 0, claimed: [] };
}

function loadRpg(): RpgState {
  try {
    const raw = localStorage.getItem(RPG_KEY);
    if (raw) return { ...freshRpg(), ...(JSON.parse(raw) as RpgState) };
  } catch {
    /* ignore */
  }
  return freshRpg();
}

function saveRpg(r: RpgState) {
  try {
    localStorage.setItem(RPG_KEY, JSON.stringify(r));
  } catch {
    /* ignore */
  }
}

export function xpToNext(level: number): number {
  return 80 + level * 60;
}

/** Levels that grant a permanent extra titah (action) per day */
const BOON_LEVELS = [2, 4, 6];

export interface QuestDef {
  id: string;
  title: string;
  desc: string;
  goal: number;
  gold: number;
  xp: number;
  progress: (r: RpgState, s: GameState, me: string) => number;
}

export const QUESTS: QuestDef[] = [
  {
    id: "visit",
    title: "Jelajahi Nusantara",
    desc: "Injakkan kaki di 4 pulau berbeda",
    goal: 4,
    gold: 80,
    xp: 60,
    progress: (r) => r.visited.length,
  },
  {
    id: "talk",
    title: "Suara Rakyat",
    desc: "Bicara dengan 5 warga",
    goal: 5,
    gold: 50,
    xp: 50,
    progress: (r) => r.talked.length,
  },
  {
    id: "chest",
    title: "Harta Karun",
    desc: "Buka 3 peti harta tersembunyi",
    goal: 3,
    gold: 100,
    xp: 80,
    progress: (r) => r.chests.length,
  },
  {
    id: "build",
    title: "Keraton Megah",
    desc: "Bangun 2 bangunan di Balairung",
    goal: 2,
    gold: 70,
    xp: 70,
    progress: (r) => r.builds,
  },
  {
    id: "conquer",
    title: "Panji Pertama",
    desc: "Taklukkan 1 pulau",
    goal: 1,
    gold: 120,
    xp: 120,
    progress: (r) => r.conquests,
  },
  {
    id: "realm",
    title: "Raja Besar",
    desc: "Kuasai 4 pulau sekaligus",
    goal: 4,
    gold: 160,
    xp: 200,
    progress: (_r, s, me) => territoriesOwnedBy(s, me).length,
  },
];

/* ------------------------------------------------------------------ */
/* Interactables                                                       */
/* ------------------------------------------------------------------ */

export type Interactable =
  | { kind: "palace"; key: string; territoryId: TerritoryId; x: number; z: number }
  | { kind: "npc"; key: string; territoryId: TerritoryId; x: number; z: number; npc: NpcSpawn }
  | { kind: "chest"; key: string; territoryId: TerritoryId; x: number; z: number; gold: number };

export interface Dialog {
  speaker: string;
  role: string;
  lines: string[];
  idx: number;
}

export interface WorldToast {
  id: number;
  text: string;
  tone: "gold" | "good" | "bad" | "info";
}

interface WorldStore {
  rpg: RpgState;
  nearby: Interactable | null;
  dialog: Dialog | null;
  court: TerritoryId | null;
  siege: TerritoryId | null;
  mapOpen: boolean;
  questOpen: boolean;
  dayElapsed: number;
  night: boolean;
  toasts: WorldToast[];
  /** Island name banner shown when you step ashore */
  arrival: { id: TerritoryId; at: number } | null;

  setNearby: (n: Interactable | null) => void;
  interact: () => void;
  advanceDialog: () => void;
  closePanels: () => void;
  openCourt: (id: TerritoryId) => void;
  toggleMap: () => void;
  toggleQuests: () => void;
  tickDay: (seconds: number) => void;
  endDay: () => void;
  enterIsland: (id: TerritoryId | null) => void;
  toast: (text: string, tone?: WorldToast["tone"]) => void;
  gainXp: (amount: number) => void;
  resetRpg: () => void;
}

/** Where rewards land: your home palace if you still hold it, else any island you own */
export function capitalOf(state: GameState, playerId: string): TerritoryId | null {
  const me = state.players.find((p) => p.id === playerId);
  if (!me) return null;
  if (state.territories[me.characterId].ownerId === playerId) return me.characterId;
  return territoriesOwnedBy(state, playerId)[0] ?? null;
}

function npcLines(npc: NpcSpawn, state: GameState, me: string): string[] {
  const t = state.territories[npc.territoryId];
  const owner = state.players.find((p) => p.id === t.ownerId);
  const ownerName = owner?.name ?? "tak bertuan";
  const char = CHARACTERS[npc.territoryId];
  const mine = t.ownerId === me;
  const mood =
    t.loyalty >= 70
      ? "Rakyat di sini bahagia, panen melimpah."
      : t.loyalty >= 40
        ? "Rakyat biasa saja… asal perut kenyang, kami tenang."
        : "Rakyat resah. Kalau begini terus, bisa ada pemberontakan!";

  switch (npc.role) {
    case "elder":
      return [
        `Selamat datang di ${t.name}. Pulau ini dikuasai ${ownerName}.`,
        `Leluhur kami berpesan: "${char.quote}"`,
        mine
          ? `Paduka, keraton menunggu titahmu. Masuklah ke Balairung untuk merekrut pasukan dan membangun.`
          : `Keraton ${t.name} punya ${t.buildings.wall > 0 ? `tembok level ${t.buildings.wall}` : "pertahanan seadanya"}. Kuasai pulau tetangganya dulu kalau mau menyerbu.`,
      ];
    case "farmer":
      return [
        mood,
        `Loyalitas ${t.loyalty}%, korupsi ${t.corruption}%. Pejabat nakal makin rakus tiap musim.`,
        mine ? "Bantu kami, Paduka — Bantu Rakyat atau Berantas Koruptor di Balairung." : "Raja kami jarang turun ke sawah…",
      ];
    case "merchant":
      return [
        `Emas di kas ${t.name}: ${t.gold}g. Pasar level ${t.buildings.market}.`,
        "Pasar menambah pendapatan tiap hari. Makin tinggi levelnya, makin deras emasnya!",
        "Konon ada peti harta di tiap pulau, di dekat pantai. Cari kilau emasnya.",
      ];
    default:
      return [
        owner && !owner.isAi
          ? "Wah, Paduka sendiri! Hormat kami."
          : `Kamu bukan orang sini ya? Hati-hati, ${ownerName} tak suka orang asing.`,
        "Malam hari raja-raja lain bergerak. Jaga perbatasanmu!",
      ];
  }
}

export const useWorldStore = create<WorldStore>((set, get) => {
  function claimQuests() {
    const { state, localPlayerId, dispatch } = useGameStore.getState();
    if (!state || !localPlayerId) return;
    const rpg = get().rpg;
    for (const q of QUESTS) {
      if (rpg.claimed.includes(q.id)) continue;
      if (q.progress(rpg, state, localPlayerId) < q.goal) continue;
      const cap = capitalOf(state, localPlayerId);
      const claimed = [...get().rpg.claimed, q.id];
      const next = { ...get().rpg, claimed };
      set({ rpg: next });
      saveRpg(next);
      if (cap && state.activePlayerId === localPlayerId) {
        dispatch({ type: "reward", playerId: localPlayerId, territoryId: cap, gold: q.gold, reason: q.title });
      }
      get().toast(`Misi selesai: ${q.title}! +${q.gold}g`, "gold");
      get().gainXp(q.xp);
    }
  }

  function patchRpg(patch: Partial<RpgState>) {
    const next = { ...get().rpg, ...patch };
    set({ rpg: next });
    saveRpg(next);
    claimQuests();
  }

  // XP from engine events the hero caused
  subscribeGameEvents((events, _state, actorId) => {
    const me = useGameStore.getState().localPlayerId;
    if (useGameStore.getState().mode !== "adventure" || actorId !== me) return;
    // Defer: we're inside gameStore.dispatch, and rewards dispatch again
    setTimeout(() => handleHeroEvents(events), 0);
  });

  function handleHeroEvents(events: Parameters<Parameters<typeof subscribeGameEvents>[0]>[0]) {
    for (const e of events) {
      if (e.type === "battle" && e.captured) {
        get().toast("Pulau ditaklukkan! +60 XP", "good");
        patchRpg({ conquests: get().rpg.conquests + 1 });
        get().gainXp(60);
      }
      if (e.type === "build" && e.building !== "antiCorruption") {
        patchRpg({ builds: get().rpg.builds + 1 });
        get().gainXp(15);
      }
    }
  }

  return {
    rpg: loadRpg(),
    nearby: null,
    dialog: null,
    court: null,
    siege: null,
    mapOpen: false,
    questOpen: false,
    dayElapsed: 0,
    night: false,
    toasts: [],
    arrival: null,

    setNearby: (n) => {
      if (get().nearby?.key !== n?.key) set({ nearby: n });
    },

    interact: () => {
      const n = get().nearby;
      const { state, localPlayerId, dispatch } = useGameStore.getState();
      if (!n || !state || !localPlayerId) return;
      if (get().dialog || get().court || get().siege) return;
      sfx.click();

      if (n.kind === "palace") {
        const owner = state.territories[n.territoryId].ownerId;
        if (owner === localPlayerId) set({ court: n.territoryId });
        else set({ siege: n.territoryId });
        return;
      }

      if (n.kind === "npc") {
        const firstTime = !get().rpg.talked.includes(n.npc.key);
        set({
          dialog: {
            speaker: n.npc.name,
            role: n.npc.role,
            lines: npcLines(n.npc, state, localPlayerId),
            idx: 0,
          },
        });
        if (firstTime) {
          patchRpg({ talked: [...get().rpg.talked, n.npc.key] });
          get().gainXp(10);
        }
        return;
      }

      if (n.kind === "chest") {
        if (get().rpg.chests.includes(n.key)) return;
        const cap = capitalOf(state, localPlayerId);
        if (!cap) return;
        if (state.activePlayerId !== localPlayerId) {
          get().toast("Tunggu pagi — raja lain sedang bergerak", "info");
          return;
        }
        sfx.coin();
        dispatch({ type: "reward", playerId: localPlayerId, territoryId: cap, gold: n.gold, reason: "Peti harta" });
        get().toast(`Peti harta! +${n.gold}g dikirim ke ${state.territories[cap].name}`, "gold");
        patchRpg({ chests: [...get().rpg.chests, n.key] });
        get().gainXp(20);
        set({ nearby: null });
      }
    },

    advanceDialog: () => {
      const d = get().dialog;
      if (!d) return;
      sfx.click();
      if (d.idx + 1 >= d.lines.length) set({ dialog: null });
      else set({ dialog: { ...d, idx: d.idx + 1 } });
    },

    closePanels: () => set({ dialog: null, court: null, siege: null, mapOpen: false, questOpen: false }),
    openCourt: (id) => set({ court: id, siege: null }),
    toggleMap: () => set({ mapOpen: !get().mapOpen, questOpen: false }),
    toggleQuests: () => set({ questOpen: !get().questOpen, mapOpen: false }),

    tickDay: (seconds) => {
      const dayElapsed = get().dayElapsed + seconds;
      if (dayElapsed >= DAY_SECONDS) {
        get().endDay();
        return;
      }
      set({ dayElapsed });
    },

    endDay: () => {
      const { state, localPlayerId, dispatch } = useGameStore.getState();
      if (!state || !localPlayerId || state.activePlayerId !== localPlayerId || state.winnerId) return;
      set({ dayElapsed: 0, night: true, court: null, siege: null, dialog: null });
      dispatch({ type: "endTurn", playerId: localPlayerId });
    },

    enterIsland: (id) => {
      player.island = id;
      if (!id) return;
      set({ arrival: { id, at: Date.now() } });
      if (!get().rpg.visited.includes(id)) {
        patchRpg({ visited: [...get().rpg.visited, id] });
        get().gainXp(15);
      }
    },

    toast: (text, tone = "info") => {
      const item = { id: Date.now() + Math.random(), text, tone };
      set({ toasts: [...get().toasts, item].slice(-4) });
      setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== item.id) }), 4200);
    },

    gainXp: (amount) => {
      let { level, xp } = get().rpg;
      xp += amount;
      const gained: number[] = [];
      while (xp >= xpToNext(level)) {
        xp -= xpToNext(level);
        level += 1;
        gained.push(level);
      }
      const next = { ...get().rpg, level, xp };
      set({ rpg: next });
      saveRpg(next);
      for (const lv of gained) {
        sfx.drum();
        const { state, localPlayerId, dispatch } = useGameStore.getState();
        if (BOON_LEVELS.includes(lv) && state && localPlayerId && state.activePlayerId === localPlayerId) {
          dispatch({ type: "boon", playerId: localPlayerId });
          get().toast(`Naik ke Level ${lv}! +1 Titah setiap hari`, "gold");
        } else {
          get().toast(`Naik ke Level ${lv}!`, "gold");
        }
      }
    },

    resetRpg: () => {
      const r = freshRpg();
      saveRpg(r);
      set({ rpg: r, dayElapsed: 0, night: false, nearby: null, dialog: null, court: null, siege: null });
    },
  };
});

// Night ends when it's the hero's turn again
useGameStore.subscribe((s, prev) => {
  if (s.mode !== "adventure" || !s.state) return;
  const mine = s.state.activePlayerId === s.localPlayerId;
  const wasMine = prev.state?.activePlayerId === prev.localPlayerId;
  if (mine && !wasMine) {
    useWorldStore.setState({ night: false, dayElapsed: 0 });
    useWorldStore.getState().toast(`Hari ${s.state.turn} dimulai — Titah: ${s.state.ap}`, "info");
  }
});

// Dev-only handle for poking the world from the console
if (import.meta.env.DEV) {
  (window as unknown as Record<string, unknown>).__world = { player, useWorldStore, useGameStore };
}
