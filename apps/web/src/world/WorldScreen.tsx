import {
  CHARACTERS,
  estimateIncomePerTurn,
  territoriesOwnedBy,
  type GameEvent,
  type TerritoryId,
} from "@13k/engine";
import { BookOpen, Cloud, CloudRain, Coins, Gamepad2, LogOut, Map as MapIcon, Menu, Moon, Play, Scroll, Sun } from "lucide-react";
import { useSettings } from "../lib/settings";
import { SettingsControls } from "../components/SettingsControls";
import { sfx } from "../lib/sfx";
import { BrandMark } from "../components/BrandMark";
import { useEffect, useMemo, useRef, useState } from "react";
import { BattleModal } from "../components/BattleModal";
import { KingPortrait } from "../components/KingPortrait";
import { useGameStore } from "../store/gameStore";
import { CourtPanel } from "./CourtPanel";
import { Minimap } from "./Minimap";
import { currentObjective, ObjectiveCompass } from "./Objective";
import { SiegePanel } from "./SiegePanel";
import { TravelPanel } from "./TravelPanel";
import { isTouchDevice, TouchControls } from "./TouchControls";
import { WorldScene } from "./WorldScene";
import { npcLook } from "./HeroModel";
import { usePortrait } from "./portraits";
import { BIOMES, ISLANDS, type NpcSpawn } from "./worldLayout";
import { DAY_SECONDS, QUESTS, placePlayerAtHome, player, restorePlayerPosition, savePlayerPosition, useWorldStore, weatherFor, xpToNext } from "./worldStore";

function eventText(e: GameEvent, names: Record<string, string>, territoryName: (id: string) => string): string | null {
  switch (e.type) {
    case "battle":
      return e.captured
        ? `${names[e.playerId]} merebut ${territoryName(e.toId)}`
        : `${names[e.playerId]} gagal menyerbu ${territoryName(e.toId)}`;
    case "kingdomEvent":
      return e.summary;
    case "recruit":
      return `${names[e.playerId]} merekrut pasukan di ${territoryName(e.territoryId)}`;
    case "build":
      return e.building === "antiCorruption" ? null : `${names[e.playerId]} membangun di ${territoryName(e.territoryId)}`;
    case "politics":
      return e.summary;
    default:
      return null;
  }
}

const TONE = {
  gold: "border-gold/60 text-gold-bright",
  good: "border-emerald-400/60 text-emerald-200",
  bad: "border-red-400/60 text-red-200",
  info: "border-white/20 text-parchment",
} as const;

interface IntroProps {
  onClose: () => void;
  name: string;
  title: string;
  region: string;
  trait: string;
  traitDesc: string;
  target: number;
  heroId: TerritoryId;
}

/** First-run onboarding: who you are, what a day is, how to move. Three short cards. */
function Onboarding({ onClose, name, title, region, trait, traitDesc, target, heroId }: IntroProps) {
  const [i, setI] = useState(0);
  const last = i === 2;
  const next = () => (last ? onClose() : setI(i + 1));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Enter" || e.code === "Space" || e.code === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        setI((v) => {
          if (v >= 2) onClose();
          return Math.min(2, v + 1);
        });
      }
      if (e.code === "ArrowLeft") setI((v) => Math.max(0, v - 1));
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b14]/65 p-4 backdrop-blur-[3px]">
      <div role="dialog" aria-modal="true" aria-labelledby="intro-title" className="panel anim-banner w-full max-w-lg overflow-hidden rounded-3xl">
        <div key={i} className="anim-fade-up p-6 sm:p-8">
          {i === 0 && (
            <div className="flex flex-col items-center text-center">
              <KingPortrait characterId={heroId} size={104} custom />
              <p className="eyebrow mt-5 text-gold">
                {title} · {region}
              </p>
              <h2 id="intro-title" className="font-display mt-1 text-4xl leading-tight font-black">
                {name}
              </h2>
              <p className="mt-3 text-parchment-dim">
                Tahtamu baru satu pulau. Satukan <b className="text-parchment">{target} pulau</b> Dwipantara di bawah panjimu — dengan pasukan, akal, atau hati rakyat.
              </p>
              <div className="mt-5 w-full rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-left">
                <p className="eyebrow text-gold-bright">Kemampuanmu · {trait}</p>
                <p className="mt-0.5 text-sm text-parchment">{traitDesc}</p>
              </div>
            </div>
          )}
          {i === 1 && (
            <div>
              <p className="eyebrow text-gold">Satu hari di Dwipantara</p>
              <h2 id="intro-title" className="font-display mt-1 text-3xl font-black">
                Siang untukmu, malam untuk lawan
              </h2>
              <ul className="mt-5 space-y-3.5">
                {[
                  { Icon: Sun, t: "Jelajahi sepuasnya", d: "Jalan, berlayar, bicara dengan warga, dan cari peti harta tidak memakan Titah." },
                  { Icon: Scroll, t: "Titah itu terbatas", d: "Merekrut, membangun, dan menyerbu memakai Titah. Kamu dapat beberapa tiap pagi." },
                  { Icon: Moon, t: "Malam, lawan bergerak", d: "Saat hari habis atau kamu istirahat, raja-raja lain mengambil giliran." },
                ].map(({ Icon, t, d }) => (
                  <li key={t} className="flex gap-3.5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold/15 text-gold">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block font-semibold text-parchment">{t}</span>
                      <span className="block text-sm text-parchment-dim">{d}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {i === 2 && (
            <div>
              <p className="eyebrow text-gold">Kendali</p>
              <h2 id="intro-title" className="font-display mt-1 text-3xl font-black">
                Cara bergerak
              </h2>
              {isTouchDevice ? (
                <ul className="mt-5 space-y-2.5 text-sm text-parchment-dim">
                  <li>Joystick kiri untuk jalan — dorong penuh untuk lari. Masuk laut = otomatis berlayar.</li>
                  <li>Geser layar untuk memutar kamera, ketuk tanah untuk jalan ke sana.</li>
                  <li>Tombol emas: bicara, buka peti, masuk keraton. Tombol kecil di sebelahnya: lompat.</li>
                </ul>
              ) : (
                <dl className="mt-5 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2.5 text-sm">
                  {(
                    [
                      [["W", "A", "S", "D"], "Jalan · masuk laut otomatis berlayar"],
                      [["Shift"], "Lari"],
                      [["Spasi"], "Lompat"],
                      [["E"], "Bicara, buka peti, masuk keraton, dermaga"],
                      [["M"], "Peta"],
                      [["J"], "Misi"],
                      [["T"], "Istirahat (akhiri hari)"],
                      [["Esc"], "Menu & pengaturan"],
                    ] as Array<[string[], string]>
                  ).map(([ks, d]) => (
                    <div key={d} className="contents">
                      <dt className="flex gap-1">
                        {ks.map((k) => (
                          <kbd key={k} className="key">
                            {k}
                          </kbd>
                        ))}
                      </dt>
                      <dd className="text-parchment-dim">{d}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <p className="mt-4 text-sm text-parchment-dim">Seret mouse untuk memutar kamera. Ikuti panah emas di bawah layar — itu tujuan misimu.</p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 border-t border-white/10 px-6 py-4 sm:px-8">
          <div className="flex gap-1.5" aria-hidden>
            {[0, 1, 2].map((d) => (
              <span key={d} className={`h-1.5 rounded-full transition-all ${d === i ? "w-6 bg-gold" : "w-1.5 bg-white/25"}`} />
            ))}
          </div>
          <button type="button" onClick={onClose} className="ml-auto rounded-lg px-3 py-2 text-sm text-parchment-dim hover:text-parchment">
            Lewati
          </button>
          <button type="button" autoFocus onClick={next} className="rounded-xl bg-gold px-5 py-2.5 font-bold text-ink hover:bg-gold-bright">
            {last ? "Mulai menjelajah" : "Lanjut"}
          </button>
        </div>
      </div>
    </div>
  );
}

function NpcPortrait({ npc, color }: { npc: NpcSpawn; color: string }) {
  const url = usePortrait(`npc-${npc.key}-${color}`, npcLook(npc.role, npc.seed, color));
  return (
    <div
      className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-gold/60"
      style={{ background: `radial-gradient(circle at 50% 35%, ${color}aa, #0c1220)` }}
    >
      {url && <img src={url} alt="" className="h-full w-full object-cover" draggable={false} />}
    </div>
  );
}

const TIPS = [
  "Korupsi naik tiap hari. Berantas koruptor sebelum rakyat memberontak.",
  "Serbuan harus berangkat dari pulau tetangga milikmu yang punya prajurit.",
  "Naik ke level 2, 4, dan 6 memberi Titah tambahan setiap hari.",
  "Tembok melindungi pulaumu dari bajak laut.",
  "Tiap pulau menyimpan satu peti harta — cari kilau emasnya dari kejauhan.",
  "Pasar menambah pendapatan emas setiap pagi.",
  "Pocong menakuti pasukan musuh dan memotong kekuatan mereka.",
];

function LoadingScreen({ day, region }: { day: number; region: string }) {
  const [tip, setTip] = useState(() => Math.floor(Math.random() * TIPS.length));
  useEffect(() => {
    const id = setInterval(() => setTip((t) => (t + 1) % TIPS.length), 2600);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="bg-atmosphere absolute inset-0 z-50 flex flex-col items-center justify-center gap-5 px-6 text-center">
      <BrandMark className="h-16 w-16 animate-pulse text-gold" />
      <div>
        <p className="eyebrow text-gold">
          Hari {day} · {region}
        </p>
        <p className="font-display mt-2 text-4xl font-black">Menyiapkan Dwipantara…</p>
      </div>
      <p key={tip} className="anim-fade-up max-w-md text-parchment-dim">
        <span className="font-semibold text-gold-bright">Tips · </span>
        {TIPS[tip]}
      </p>
    </div>
  );
}

export function WorldScreen() {
  const state = useGameStore((s) => s.state);
  const meId = useGameStore((s) => s.localPlayerId);
  const lastBattle = useGameStore((s) => s.lastBattle);
  const dismissBattle = useGameStore((s) => s.dismissBattle);
  const reset = useGameStore((s) => s.reset);
  const aiThinking = useGameStore((s) => s.aiThinking);
  const lastEvents = useGameStore((s) => s.lastEvents);
  const clearError = useGameStore((s) => s.clearError);

  const w = useWorldStore();
  const [hint, setHint] = useState(() => localStorage.getItem("13k-world-hint") !== "1");
  const [ready, setReady] = useState(false);
  // Hold the battle report while the siege plays out in the world
  const [holdBattle, setHoldBattle] = useState(false);
  const [paused, setPaused] = useState(false);
  const quality = useSettings((s) => s.quality);
  const me = state?.players.find((p) => p.id === meId);
  const heroId = me?.characterId;

  // Spawn at home palace once
  const spawned = useRef(false);
  if (!spawned.current && heroId) {
    if (!restorePlayerPosition()) placePlayerAtHome(heroId);
    spawned.current = true;
  }

  // Keep the king's position across reloads; drop the map marker once he arrives
  useEffect(() => {
    const id = setInterval(() => {
      savePlayerPosition();
      const wp = useWorldStore.getState().waypoint;
      if (wp && Math.hypot(player.x - wp.x, player.z - wp.z) < 5) {
        useWorldStore.getState().setWaypoint(null);
        useWorldStore.getState().toast("Sampai di penanda", "good");
      }
    }, 1000);
    return () => {
      clearInterval(id);
      savePlayerPosition();
    };
  }, []);

  const myTurn = Boolean(state && state.activePlayerId === meId);
  const blocked = Boolean(w.dialog || w.court || w.siege || w.travel || w.mapOpen || w.questOpen || lastBattle || !myTurn || hint || paused);

  // Day clock
  useEffect(() => {
    if (blocked) return;
    const id = setInterval(() => useWorldStore.getState().tickDay(0.25), 250);
    return () => clearInterval(id);
  }, [blocked]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "SELECT") return;
      const ws = useWorldStore.getState();
      if (e.code === "Escape") {
        const anyOpen = ws.dialog || ws.court || ws.siege || ws.travel || ws.mapOpen || ws.questOpen;
        if (anyOpen) ws.closePanels();
        else setPaused((p) => !p);
        clearError();
        return;
      }
      if (ws.dialog && (e.code === "KeyE" || e.code === "Space" || e.code === "Enter")) {
        e.preventDefault();
        ws.advanceDialog();
        return;
      }
      if (ws.court || ws.siege || ws.travel) return;
      if (e.code === "KeyE") ws.interact();
      if (e.code === "KeyM") ws.toggleMap();
      if (e.code === "KeyJ") ws.toggleQuests();
      if (e.code === "KeyT" && !ws.mapOpen) ws.endDay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [clearError]);

  useEffect(() => {
    if (!lastBattle || !meId || lastBattle.playerId !== meId) return;
    const isl = ISLANDS[lastBattle.toId];
    useWorldStore.getState().emitFx("battle", isl.gate[0], isl.gate[1]);
    setHoldBattle(true);
    sfx.drum();
    const a = setTimeout(() => sfx.drum(), 600);
    const b = setTimeout(() => sfx.drum(), 1200);
    const id = setTimeout(() => setHoldBattle(false), 2300);
    return () => [a, b, id].forEach(clearTimeout);
  }, [lastBattle, meId]);

  // Losing every island ends the adventure
  const setScreen = useGameStore((s) => s.setScreen);
  const ownedCount = state && meId ? territoriesOwnedBy(state, meId).length : 1;
  useEffect(() => {
    if (ownedCount === 0) setScreen("victory");
  }, [ownedCount, setScreen]);

  // Clear stale engine errors when panels close
  useEffect(() => {
    if (!w.court && !w.siege) clearError();
  }, [w.court, w.siege, clearError]);

  const names = useMemo(() => Object.fromEntries((state?.players ?? []).map((p) => [p.id, p.name])), [state?.players]);

  if (!state || !me || !heroId || !meId) return null;

  const owned = territoriesOwnedBy(state, meId);
  const gold = owned.reduce((sum, id) => sum + state.territories[id].gold, 0);
  const income = estimateIncomePerTurn(state, meId);
  const dayFrac = Math.min(1, w.dayElapsed / DAY_SECONDS);
  const hero = CHARACTERS[heroId];
  const xpNeed = xpToNext(w.rpg.level);
  const activeQuests = QUESTS.filter((q) => !w.rpg.claimed.includes(q.id)).slice(0, 3);
  const nightLog = lastEvents
    .filter((e) => "playerId" in e && e.playerId !== meId)
    .map((e) => eventText(e, names, (id) => state.territories[id as keyof typeof state.territories]?.name ?? id))
    .filter(Boolean)
    .slice(-5);

  const objective = w.waypoint ? { label: "Penanda peta", x: w.waypoint.x, z: w.waypoint.z } : currentObjective(w.rpg, state, meId);
  const weather = weatherFor(state.turn);

  const ownerColorOf = (id: keyof typeof state.territories) =>
    state.players.find((p) => p.id === state.territories[id].ownerId)?.color ?? "#8a96a3";

  const prompt = (() => {
    const n = w.nearby;
    if (!n) return null;
    if (n.kind === "chest") return "Buka peti harta";
    if (n.kind === "dock") return "Berlayar dari dermaga";
    if (n.kind === "shrine") return "Ziarah di petilasan";
    if (n.kind === "npc") return `Bicara dengan ${n.npc.name}`;
    const t = state.territories[n.territoryId];
    return t.ownerId === meId ? `Masuk Balairung ${t.name}` : `Serbu keraton ${t.name}`;
  })();

  const dawnShowing = Boolean(w.dawn && Date.now() - w.dawn.at < 5200);
  const arrivalShown = w.arrival && Date.now() - w.arrival.at < 3500 && !dawnShowing;
  const arrivalT = w.arrival ? state.territories[w.arrival.id] : null;
  const arrivalOwner = arrivalT ? state.players.find((p) => p.id === arrivalT.ownerId) : null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-ink select-none">
      <WorldScene key={quality} state={state} heroId={heroId} blocked={blocked} onReady={() => setReady(true)} />
      {!ready && <LoadingScreen day={state.turn} region={hero.region} />}

      {/* ------------- Top-left: king status ------------- */}
      <div className="pointer-events-none absolute top-4 left-4 z-20 flex origin-top-left flex-col gap-3 max-sm:top-2 max-sm:left-2 max-sm:scale-[0.78] [@media(max-height:520px)]:top-2 [@media(max-height:520px)]:left-2 [@media(max-height:520px)]:scale-[0.7]">
        <div className="panel pointer-events-auto flex w-[300px] items-center gap-3 rounded-2xl p-3">
          <div className="relative">
            <KingPortrait characterId={heroId} size={56} custom />
            <span className="font-display tabular absolute -right-1 -bottom-1 grid h-6 min-w-6 place-items-center rounded-full bg-gold px-1 text-xs font-black text-ink">
              {w.rpg.level}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display truncate text-lg leading-tight font-extrabold">{me.name}</p>
            <p className="truncate text-xs text-parchment-dim">{hero.title}</p>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10" title={`XP ${w.rpg.xp}/${xpNeed}`}>
              <div className="h-full rounded-full bg-gradient-to-r from-gold to-gold-bright" style={{ width: `${(w.rpg.xp / xpNeed) * 100}%` }} />
            </div>
          </div>
        </div>

        <div className="panel pointer-events-auto flex w-[300px] items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-sm">
          <span className="flex items-center gap-1.5" title="Total emas semua pulau">
            <Coins className="h-4 w-4 text-gold" />
            <b className="tabular">{gold}</b>
            <span className="tabular text-xs text-emerald-300">+{income}</span>
          </span>
          <span title="Pulau dikuasai" className="tabular">
            🏝 <b>{owned.length}</b>/{state.winTarget}
          </span>
          <span className="flex items-center gap-1" title="Titah (aksi) tersisa hari ini">
            {Array.from({ length: Math.max(state.ap, 0) }, (_, i) => (
              <span key={i} className="h-2.5 w-2.5 rotate-45 bg-gold-bright" />
            ))}
            {state.ap <= 0 && <span className="text-xs text-parchment-dim">Titah habis</span>}
          </span>
        </div>

        {/* Quest tracker — on narrow screens it lives behind the Misi button */}
        <div className="panel pointer-events-auto w-[300px] rounded-2xl p-3 max-lg:hidden">
          <button type="button" onClick={w.toggleQuests} className="eyebrow flex w-full items-center justify-between text-gold">
            <span className="flex items-center gap-1.5">
              <Scroll className="h-3.5 w-3.5" /> Misi
            </span>
            <span className="text-parchment-dim">J</span>
          </button>
          <ul className="mt-2 space-y-2">
            {activeQuests.map((q) => {
              const p = Math.min(q.goal, q.progress(w.rpg, state, meId));
              return (
                <li key={q.id} className="text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold">{q.title}</span>
                    <span className="tabular text-parchment-dim">
                      {p}/{q.goal}
                    </span>
                  </div>
                  <p className="text-xs text-parchment-dim">{q.desc}</p>
                </li>
              );
            })}
            {activeQuests.length === 0 && <li className="text-sm text-parchment-dim">Semua misi selesai. Taklukkan Nusantara!</li>}
          </ul>
        </div>
      </div>

      {/* ------------- Top-right: day + minimap ------------- */}
      <div className="absolute top-4 right-4 z-20 flex w-[200px] origin-top-right max-sm:w-[150px] flex-col gap-3 max-sm:top-2 max-sm:right-2 max-sm:scale-[0.78] lg:w-[240px] [@media(max-height:520px)]:top-2 [@media(max-height:520px)]:right-2 [@media(max-height:520px)]:scale-[0.7]">
        <div className="panel rounded-2xl px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="font-display tabular text-xl font-black">Hari {state.turn}</span>
            <span className="flex items-center gap-1.5 text-xs text-parchment-dim" title={`Cuaca: ${weather}`}>
              {weather !== "cerah" && !(w.night || !myTurn) && (weather === "hujan" ? <CloudRain className="h-5 w-5 text-sky-300" /> : <Cloud className="h-5 w-5 text-slate-300" />)}
              {w.night || !myTurn ? <Moon className="h-5 w-5 text-sky-300" /> : weather === "cerah" && <Sun className="h-5 w-5 text-gold-bright" />}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-amber-300 via-gold to-orange-500" style={{ width: `${dayFrac * 100}%` }} />
          </div>
          <button
            type="button"
            disabled={!myTurn}
            onClick={() => w.endDay()}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-gold/40 py-2 text-sm font-bold text-gold-bright transition hover:bg-gold hover:text-ink disabled:opacity-40"
          >
            <Moon className="h-4 w-4" /> Istirahat {!isTouchDevice && <kbd className="key">T</kbd>}
          </button>
        </div>
        <button
          type="button"
          onClick={w.toggleMap}
          className="panel block aspect-[1.6] overflow-hidden rounded-2xl p-1 transition hover:border-gold/70 max-sm:hidden"
          aria-label="Buka peta (M)"
        >
          <Minimap state={state} meId={meId} objective={objective} />
        </button>
        <div className="flex gap-2">
          <button type="button" onClick={w.toggleMap} className="panel flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold">
            <MapIcon className="h-4 w-4" /> Peta
          </button>
          <button type="button" onClick={w.toggleQuests} className="panel flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold">
            <BookOpen className="h-4 w-4" /> Misi
          </button>
          <button type="button" onClick={() => setPaused(true)} className="panel flex items-center justify-center rounded-xl px-3 py-2" aria-label="Menu (Esc)">
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ------------- Toasts + objective ------------- */}
      <div role="status" aria-live="polite" className="pointer-events-none absolute top-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2">
        {w.toasts.map((t) => (
          <div key={t.id} className={`panel anim-fade-up rounded-xl border px-4 py-2 text-sm font-semibold ${TONE[t.tone]}`}>
            {t.text}
          </div>
        ))}
      </div>

      {/* ------------- Dawn title card ------------- */}
      {w.dawn && Date.now() - w.dawn.at < 5200 && myTurn && (
        <div key={w.dawn.at} className="anim-dawn pointer-events-none absolute inset-x-0 top-[16%] flex flex-col items-center text-center">
          <p className="eyebrow text-gold-bright drop-shadow">Fajar menyingsing</p>
          <p className="font-display text-7xl font-black text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.55)]">Hari {w.dawn.day}</p>
          <p className="tabular mt-1 text-sm font-semibold text-white/90 drop-shadow">
            +{w.dawn.income} emas · {w.dawn.ap} titah · {weatherFor(w.dawn.day)}
          </p>
          {w.dawn.events.length > 0 && (
            <ul className="panel mt-3 max-w-md rounded-xl px-4 py-2 text-left text-sm">
              {w.dawn.events.map((e, i) => {
                const text = eventText(e, names, (id) => state.territories[id as keyof typeof state.territories]?.name ?? id);
                return text ? <li key={i}>• {text}</li> : null;
              })}
            </ul>
          )}
        </div>
      )}

      {/* ------------- Island arrival banner ------------- */}
      {arrivalShown && arrivalT && (
        <div key={w.arrival!.at} className="anim-banner pointer-events-none absolute top-[18%] left-1/2 -translate-x-1/2 text-center">
          <p className="eyebrow text-gold-bright drop-shadow">{arrivalOwner ? `Wilayah ${arrivalOwner.name}` : "Tanah tak bertuan"}</p>
          <p className="font-display text-6xl font-black text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]">{arrivalT.name}</p>
          <p className="mt-1 text-sm font-semibold text-white/85 drop-shadow">
            {BIOMES[w.arrival!.id].label} · loyalitas {arrivalT.loyalty}%
          </p>
        </div>
      )}

      {/* ------------- Objective compass ------------- */}
      {myTurn && !blocked && !w.dialog && (
        <div className={`pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 ${isTouchDevice ? "bottom-64" : "bottom-24"}`}>
          <ObjectiveCompass objective={objective} />
        </div>
      )}

      {/* ------------- Interaction prompt ------------- */}
      {prompt && !blocked && (
        <div className={`panel anim-fade-up absolute left-1/2 z-20 flex max-w-[90vw] -translate-x-1/2 items-center gap-3 rounded-full py-2 pr-5 pl-2 text-base font-semibold whitespace-nowrap ${isTouchDevice ? "bottom-48" : "bottom-10"}`}>
          {!isTouchDevice && <kbd className="key">E</kbd>} {prompt}
        </div>
      )}
      {player.onBoat && !prompt && !blocked && (
        <div className={`absolute left-1/2 -translate-x-1/2 rounded-full bg-ink/70 px-4 py-1.5 text-sm whitespace-nowrap text-parchment-dim ${isTouchDevice ? "bottom-48" : "bottom-10"}`}>
          ⛵ Berlayar — arahkan ke pulau mana saja
        </div>
      )}

      {isTouchDevice && myTurn && !w.court && !w.siege && !w.travel && !w.mapOpen && !w.questOpen && !paused && !hint && !lastBattle && (
        <TouchControls canInteract={Boolean(w.nearby || w.dialog)} />
      )}

      {/* ------------- Dialog ------------- */}
      {w.dialog && (
        <button
          type="button"
          onClick={w.advanceDialog}
          className="panel anim-fade-up absolute bottom-8 left-1/2 z-20 w-[min(92vw,680px)] -translate-x-1/2 rounded-2xl p-5 text-left"
        >
          <div className="flex gap-4">
            {w.dialog.npc && <NpcPortrait npc={w.dialog.npc} color={ownerColorOf(w.dialog.npc.territoryId)} />}
            <div className="min-w-0 flex-1">
              <p className="eyebrow text-gold">{w.dialog.speaker}</p>
              <p className="font-display mt-2 text-xl leading-snug font-semibold text-parchment">{w.dialog.lines[w.dialog.idx]}</p>
            </div>
          </div>
          <p className="mt-3 text-right text-xs text-parchment-dim">
            {w.dialog.idx + 1}/{w.dialog.lines.length} · <kbd className="key">E</kbd> lanjut
          </p>
        </button>
      )}

      {/* ------------- Night: rivals move ------------- */}
      {!myTurn && !state.winnerId && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0a1428]/55">
          <div className="panel anim-fade-up w-[min(90vw,460px)] rounded-2xl p-6 text-center">
            <Moon className="mx-auto h-8 w-8 text-sky-300" />
            <p className="font-display mt-2 text-3xl font-black">Malam tiba</p>
            <p className="mt-1 text-sm text-parchment-dim">
              {aiThinking ? `${names[state.activePlayerId]} sedang bergerak…` : "Raja-raja lain bergerak…"}
            </p>
            {nightLog.length > 0 && (
              <ul className="mt-4 space-y-1 text-left text-sm text-parchment">
                {nightLog.map((l, i) => (
                  <li key={i}>• {l}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* ------------- Map ------------- */}
      {w.mapOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-6" onClick={w.toggleMap}>
          <div role="dialog" aria-modal="true" aria-label="Peta Nusantara" className="panel w-full max-w-5xl rounded-2xl p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-2xl font-black">Peta Nusantara</h2>
              <div className="flex flex-wrap gap-3 text-xs">
                {state.players.map((p) => (
                  <span key={p.id} className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />
                    {p.name} <b className="tabular">{territoriesOwnedBy(state, p.id).length}</b>
                  </span>
                ))}
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-yellow-400" /> peti harta
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-sky-300" /> dermaga
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 bg-amber-100" /> kampung
                </span>
              </div>
            </div>
            <div className="aspect-[1.6] overflow-hidden rounded-xl">
              <Minimap state={state} meId={meId} big objective={objective} />
            </div>
            <p className="mt-2.5 text-xs text-parchment-dim">
              Klik peta untuk memasang penanda — panah emas akan menuntunmu ke sana. Klik penandanya lagi untuk menghapus.
            </p>
          </div>
        </div>
      )}

      {/* ------------- Quest log ------------- */}
      {w.questOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-6" onClick={w.toggleQuests}>
          <div role="dialog" aria-modal="true" aria-label="Kitab Misi" className="panel w-full max-w-lg rounded-2xl p-5" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow text-gold">Kitab Misi</p>
            <h2 className="font-display text-3xl font-black">Perjalanan {me.name}</h2>
            <ul className="mt-4 space-y-3">
              {QUESTS.map((q) => {
                const done = w.rpg.claimed.includes(q.id);
                const p = Math.min(q.goal, q.progress(w.rpg, state, meId));
                return (
                  <li key={q.id} className={`rounded-xl border p-3 ${done ? "border-emerald-400/40 opacity-60" : "border-white/10"}`}>
                    <div className="flex justify-between gap-3">
                      <span className="font-display text-lg font-bold">
                        {done ? "✓ " : ""}
                        {q.title}
                      </span>
                      <span className="tabular text-sm text-gold-bright">
                        +{q.gold} emas · +{q.xp} XP
                      </span>
                    </div>
                    <p className="text-sm text-parchment-dim">{q.desc}</p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gold" style={{ width: `${(p / q.goal) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-xs text-parchment-dim">Naik ke level 2, 4, dan 6 memberi +1 Titah permanen tiap hari.</p>
          </div>
        </div>
      )}

      {paused && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b14]/75 p-6 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-label="Menu jeda" className="panel anim-banner w-full max-w-sm rounded-2xl p-6 text-center">
            <BrandMark className="mx-auto h-10 w-10 text-gold" />
            <p className="eyebrow mt-3 text-gold">Jeda · Hari {state.turn}</p>
            <h2 className="font-display text-3xl font-black">Dwipantara</h2>
            <div className="mt-6 flex flex-col gap-2.5">
              <button type="button" onClick={() => setPaused(false)} autoFocus className="flex items-center justify-center gap-2 rounded-xl bg-gold py-3 font-bold text-ink hover:bg-gold-bright">
                <Play className="h-4 w-4" /> Lanjutkan
              </button>
              <SettingsControls onQualityChange={() => setReady(false)} />
              <button
                type="button"
                onClick={() => {
                  setPaused(false);
                  setHint(true);
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 py-3 font-semibold hover:border-gold/60"
              >
                <Gamepad2 className="h-4 w-4" /> Cara bermain
              </button>
              <button type="button" onClick={reset} className="flex items-center justify-center gap-2 rounded-xl border border-white/15 py-3 font-semibold text-parchment-dim hover:border-red-400/60 hover:text-parchment">
                <LogOut className="h-4 w-4" /> Simpan & keluar ke menu
              </button>
            </div>
            <p className="mt-4 text-xs text-parchment-dim">Progres tersimpan otomatis setiap aksi.</p>
          </div>
        </div>
      )}

      {w.court && <CourtPanel state={state} meId={meId} territoryId={w.court} onClose={w.closePanels} />}
      {w.travel && <TravelPanel state={state} meId={meId} from={w.travel} onClose={w.closePanels} />}
      {w.warp && Date.now() - w.warp < 1000 && <div key={w.warp} className="anim-warp pointer-events-none fixed inset-0 z-[45] bg-[#070b14]" />}
      {w.siege && <SiegePanel state={state} meId={meId} territoryId={w.siege} onClose={w.closePanels} />}
      {lastBattle && !holdBattle && <BattleModal battle={lastBattle} state={state} onClose={dismissBattle} />}

      {hint && ready && (
        <Onboarding
          name={me.name}
          title={hero.title}
          region={hero.region}
          trait={hero.traitName}
          traitDesc={hero.traitDesc}
          target={state.winTarget}
          heroId={heroId}
          onClose={() => {
            localStorage.setItem("13k-world-hint", "1");
            setHint(false);
          }}
        />
      )}
    </div>
  );
}
