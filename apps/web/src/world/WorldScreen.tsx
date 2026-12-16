import {
  CHARACTERS,
  estimateIncomePerTurn,
  territoriesOwnedBy,
  type GameEvent,
} from "@13k/engine";
import { BookOpen, Coins, LogOut, Map as MapIcon, Moon, Scroll, Sun } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BattleModal } from "../components/BattleModal";
import { KingPortrait } from "../components/KingPortrait";
import { useGameStore } from "../store/gameStore";
import { CourtPanel } from "./CourtPanel";
import { Minimap } from "./Minimap";
import { SiegePanel } from "./SiegePanel";
import { WorldScene } from "./WorldScene";
import { DAY_SECONDS, QUESTS, placePlayerAtHome, player, useWorldStore, xpToNext } from "./worldStore";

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

function ControlsHint({ onClose }: { onClose: () => void }) {
  return (
    <div className="panel anim-fade-up pointer-events-auto absolute bottom-6 left-1/2 w-[min(92vw,560px)] -translate-x-1/2 rounded-2xl p-5">
      <p className="eyebrow text-gold">Cara bermain</p>
      <h3 className="font-display mt-1 text-2xl font-black">Jelajahi Nusantara, rebut 13 kerajaan</h3>
      <ul className="mt-3 grid grid-cols-2 gap-x-5 gap-y-2 text-sm text-parchment-dim">
        <li>
          <kbd className="key">W</kbd> <kbd className="key">A</kbd> <kbd className="key">S</kbd> <kbd className="key">D</kbd> jalan
        </li>
        <li>
          <kbd className="key">Shift</kbd> lari · laut = otomatis berlayar
        </li>
        <li>
          Seret mouse putar kamera · klik tanah untuk jalan
        </li>
        <li>
          <kbd className="key">E</kbd> bicara / buka peti / masuk keraton
        </li>
        <li>
          <kbd className="key">M</kbd> peta · <kbd className="key">J</kbd> misi
        </li>
        <li>
          <kbd className="key">T</kbd> istirahat (akhiri hari)
        </li>
      </ul>
      <p className="mt-3 text-sm text-parchment-dim">
        Tiap hari kamu punya beberapa <b className="text-gold-bright">Titah</b> untuk merekrut, membangun, atau menyerbu. Saat malam, raja-raja lain bergerak.
      </p>
      <button type="button" onClick={onClose} className="mt-4 w-full rounded-xl bg-gold py-2.5 font-bold text-ink hover:bg-gold-bright">
        Ayo berangkat
      </button>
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
  const me = state?.players.find((p) => p.id === meId);
  const heroId = me?.characterId;

  // Spawn at home palace once
  const spawned = useRef(false);
  if (!spawned.current && heroId) {
    placePlayerAtHome(heroId);
    spawned.current = true;
  }

  const myTurn = Boolean(state && state.activePlayerId === meId);
  const blocked = Boolean(w.dialog || w.court || w.siege || w.mapOpen || w.questOpen || lastBattle || !myTurn || hint);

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
        ws.closePanels();
        clearError();
        return;
      }
      if (ws.dialog && (e.code === "KeyE" || e.code === "Space" || e.code === "Enter")) {
        e.preventDefault();
        ws.advanceDialog();
        return;
      }
      if (ws.court || ws.siege) return;
      if (e.code === "KeyE") ws.interact();
      if (e.code === "KeyM") ws.toggleMap();
      if (e.code === "KeyJ") ws.toggleQuests();
      if (e.code === "KeyT" && !ws.mapOpen) ws.endDay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [clearError]);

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

  const prompt = (() => {
    const n = w.nearby;
    if (!n) return null;
    if (n.kind === "chest") return "Buka peti harta";
    if (n.kind === "npc") return `Bicara dengan ${n.npc.name}`;
    const t = state.territories[n.territoryId];
    return t.ownerId === meId ? `Masuk Balairung ${t.name}` : `Serbu keraton ${t.name}`;
  })();

  const arrivalShown = w.arrival && Date.now() - w.arrival.at < 3500;
  const arrivalT = w.arrival ? state.territories[w.arrival.id] : null;
  const arrivalOwner = arrivalT ? state.players.find((p) => p.id === arrivalT.ownerId) : null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-ink select-none">
      <WorldScene state={state} heroId={heroId} blocked={blocked} onReady={() => setReady(true)} />
      {!ready && (
        <div className="bg-atmosphere absolute inset-0 z-50 flex flex-col items-center justify-center gap-4">
          <p className="eyebrow text-gold">Hari {state.turn}</p>
          <p className="font-display animate-pulse text-4xl font-black">Menyiapkan Nusantara…</p>
        </div>
      )}

      {/* ------------- Top-left: king status ------------- */}
      <div className="pointer-events-none absolute top-4 left-4 flex flex-col gap-3">
        <div className="panel pointer-events-auto flex w-[300px] items-center gap-3 rounded-2xl p-3">
          <div className="relative">
            <KingPortrait characterId={heroId} size={56} />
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

        {/* Quest tracker */}
        <div className="panel pointer-events-auto w-[300px] rounded-2xl p-3">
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
      <div className="absolute top-4 right-4 flex w-[240px] flex-col gap-3">
        <div className="panel rounded-2xl px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="font-display tabular text-xl font-black">Hari {state.turn}</span>
            {w.night || !myTurn ? <Moon className="h-5 w-5 text-sky-300" /> : <Sun className="h-5 w-5 text-gold-bright" />}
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
            <Moon className="h-4 w-4" /> Istirahat <kbd className="key">T</kbd>
          </button>
        </div>
        <button
          type="button"
          onClick={w.toggleMap}
          className="panel block aspect-[1.6] overflow-hidden rounded-2xl p-1 transition hover:border-gold/70"
          aria-label="Buka peta (M)"
        >
          <Minimap state={state} meId={meId} />
        </button>
        <div className="flex gap-2">
          <button type="button" onClick={w.toggleMap} className="panel flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold">
            <MapIcon className="h-4 w-4" /> Peta
          </button>
          <button type="button" onClick={w.toggleQuests} className="panel flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold">
            <BookOpen className="h-4 w-4" /> Misi
          </button>
          <button type="button" onClick={reset} className="panel flex items-center justify-center rounded-xl px-3 py-2" aria-label="Keluar ke menu">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ------------- Toasts ------------- */}
      <div className="pointer-events-none absolute top-4 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
        {w.toasts.map((t) => (
          <div key={t.id} className={`panel anim-fade-up rounded-xl border px-4 py-2 text-sm font-semibold ${TONE[t.tone]}`}>
            {t.text}
          </div>
        ))}
      </div>

      {/* ------------- Island arrival banner ------------- */}
      {arrivalShown && arrivalT && (
        <div key={w.arrival!.at} className="anim-banner pointer-events-none absolute top-[18%] left-1/2 -translate-x-1/2 text-center">
          <p className="eyebrow text-gold-bright drop-shadow">{arrivalOwner ? `Wilayah ${arrivalOwner.name}` : "Tanah tak bertuan"}</p>
          <p className="font-display text-6xl font-black text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]">{arrivalT.name}</p>
        </div>
      )}

      {/* ------------- Interaction prompt ------------- */}
      {prompt && !blocked && (
        <div className="panel anim-fade-up absolute bottom-10 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full py-2 pr-5 pl-2 text-base font-semibold">
          <kbd className="key">E</kbd> {prompt}
        </div>
      )}
      {player.onBoat && !prompt && !blocked && (
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 rounded-full bg-ink/70 px-4 py-1.5 text-sm text-parchment-dim">
          ⛵ Berlayar — arahkan ke pulau mana saja
        </div>
      )}

      {/* ------------- Dialog ------------- */}
      {w.dialog && (
        <button
          type="button"
          onClick={w.advanceDialog}
          className="panel anim-fade-up absolute bottom-8 left-1/2 w-[min(92vw,680px)] -translate-x-1/2 rounded-2xl p-5 text-left"
        >
          <p className="eyebrow text-gold">{w.dialog.speaker}</p>
          <p className="font-display mt-2 text-xl leading-snug font-semibold text-parchment">{w.dialog.lines[w.dialog.idx]}</p>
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
          <div className="panel w-full max-w-5xl rounded-2xl p-4" onClick={(e) => e.stopPropagation()}>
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
              </div>
            </div>
            <div className="aspect-[1.6] overflow-hidden rounded-xl">
              <Minimap state={state} meId={meId} big />
            </div>
          </div>
        </div>
      )}

      {/* ------------- Quest log ------------- */}
      {w.questOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-6" onClick={w.toggleQuests}>
          <div className="panel w-full max-w-lg rounded-2xl p-5" onClick={(e) => e.stopPropagation()}>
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

      {w.court && <CourtPanel state={state} meId={meId} territoryId={w.court} onClose={w.closePanels} />}
      {w.siege && <SiegePanel state={state} meId={meId} territoryId={w.siege} onClose={w.closePanels} />}
      {lastBattle && <BattleModal battle={lastBattle} state={state} onClose={dismissBattle} />}

      {hint && (
        <ControlsHint
          onClose={() => {
            localStorage.setItem("13k-world-hint", "1");
            setHint(false);
          }}
        />
      )}
    </div>
  );
}
