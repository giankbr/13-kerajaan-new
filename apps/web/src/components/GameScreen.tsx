import {
  estimateIncomePerTurn,
  CHARACTERS,
  type TerritoryId,
} from "@13k/engine";
import {
  AlertTriangle,
  Coins,
  Crown,
  FastForward,
  HelpCircle,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { sfx } from "../lib/sfx";
import { Archipelago3D } from "../scene/Archipelago3D";
import { useGameStore } from "../store/gameStore";
import { BattleModal } from "./BattleModal";
import { BottomCommandDock } from "./BottomCommandDock";
import { EventLog } from "./EventLog";
import { GuideBanner } from "./GuideBanner";
import { KingPortrait } from "./KingPortrait";
import { PassOverlay } from "./PassOverlay";

export function GameScreen() {
  const state = useGameStore((s) => s.state);
  const localPlayerId = useGameStore((s) => s.localPlayerId);
  const selected = useGameStore((s) => s.selectedTerritory);
  const attackFrom = useGameStore((s) => s.attackFrom);
  const moveFrom = useGameStore((s) => s.moveFrom);
  const capturedFlash = useGameStore((s) => s.capturedFlash);
  const attackFx = useGameStore((s) => s.attackFx);
  const islandPopup = useGameStore((s) => s.islandPopup);
  const aiThinking = useGameStore((s) => s.aiThinking);
  const threat = useGameStore((s) => s.threat);
  const toasts = useGameStore((s) => s.toasts);
  const undoStack = useGameStore((s) => s.undoStack);
  const lastBattle = useGameStore((s) => s.lastBattle);
  const dismissBattle = useGameStore((s) => s.dismissBattle);
  const selectTerritory = useGameStore((s) => s.selectTerritory);
  const setAttackFrom = useGameStore((s) => s.setAttackFrom);
  const setMoveFrom = useGameStore((s) => s.setMoveFrom);
  const dispatch = useGameStore((s) => s.dispatch);
  const undo = useGameStore((s) => s.undo);
  const lastEvents = useGameStore((s) => s.lastEvents);
  const showPass = useGameStore((s) => s.showPass);
  const mode = useGameStore((s) => s.mode);
  const roomCode = useGameStore((s) => s.roomCode);
  const reset = useGameStore((s) => s.reset);
  const [muted, setMuted] = useState(sfx.muted);
  const [showHelp, setShowHelp] = useState(false);

  if (!state || !localPlayerId) return null;

  const active = state.players.find((p) => p.id === state.activePlayerId);
  const me = state.players.find((p) => p.id === localPlayerId);
  const meChar = me ? CHARACTERS[me.characterId] : null;
  const isMyTurn = state.activePlayerId === localPlayerId;
  const winTarget = state.winTarget ?? 13;
  const incomeDelta = estimateIncomePerTurn(state, localPlayerId);

  const myTerritories = Object.values(state.territories).filter(
    (t) => t.ownerId === localPlayerId,
  );
  const totalGold = myTerritories.reduce((s, t) => s + t.gold, 0);
  const totalPop = myTerritories.reduce((s, t) => s + t.population, 0);
  const selT = selected ? state.territories[selected] : null;
  const canUndo =
    isMyTurn && undoStack.length > 0 && !aiThinking && !showPass;

  const onSelect = (id: TerritoryId) => {
    if (attackFrom) {
      const from = state.territories[attackFrom];
      if (
        from.neighbors.includes(id) &&
        state.territories[id].ownerId !== localPlayerId
      ) {
        dispatch({
          type: "attack",
          playerId: localPlayerId,
          fromId: attackFrom,
          toId: id,
        });
        setAttackFrom(null);
        return;
      }
    }
    if (moveFrom) {
      const from = state.territories[moveFrom];
      if (
        from.neighbors.includes(id) &&
        state.territories[id].ownerId === localPlayerId
      ) {
        dispatch({
          type: "move",
          playerId: localPlayerId,
          fromId: moveFrom,
          toId: id,
        });
        setMoveFrom(null);
        return;
      }
    }
    selectTerritory(id);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#1f8fa8]">
      <Archipelago3D
        state={state}
        selected={selected}
        attackFrom={attackFrom}
        capturedFlash={capturedFlash}
        attackFx={attackFx}
        islandPopup={islandPopup}
        onSelect={onSelect}
      />

      {showPass && <PassOverlay />}
      {lastBattle && (
        <BattleModal battle={lastBattle} state={state} onClose={dismissBattle} />
      )}
      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 px-4 backdrop-blur-sm">
          <div className="anim-banner max-w-md rounded-sm border-2 border-gold/60 bg-ink-soft p-5 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-gold-bright">
              Cara Main 13 Kerajaan
            </h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-parchment-dim">
              <li>
                <strong className="text-parchment">1. 2 Aksi / giliran:</strong>{" "}
                Rekrut, politik, bangun, buru, atau serang — lalu Akhiri Turn.
              </li>
              <li>
                <strong className="text-parchment">2. Preview & Undo:</strong>{" "}
                Lihat peluang sebelum serang. Salah? Undo sebelum end turn.
              </li>
              <li>
                <strong className="text-parchment">3. Ancaman AI:</strong>{" "}
                Banner merah di atas = pulau mana yang kemungkinan diserang.
              </li>
              <li>
                <strong className="text-parchment">4. Menang:</strong>{" "}
                Quick = {winTarget === 7 ? "7" : "7"} pulau · Epic = 13 pulau.
                Mode sekarang:{" "}
                <strong className="text-gold">
                  {state.sessionMode === "quick" ? "Quick" : "Epic"} ({winTarget})
                </strong>
                .
              </li>
            </ul>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="mt-5 w-full rounded-sm bg-gold py-2 text-xs font-bold text-ink hover:bg-gold-bright"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}

      {/* Top HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-[#0b1f2c]/95 via-[#0b1f2c]/70 to-transparent px-4 py-2.5">
        <div className="pointer-events-auto flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-sm border border-gold/60 bg-ink/90 px-3 py-1 shadow-lg">
            <Crown className="h-4 w-4 text-gold" />
            <span className="font-display text-lg font-bold tracking-wide text-gold-bright">
              13 KERAJAAN
            </span>
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <span className="flex items-center gap-1.5 rounded-sm border border-gold/40 bg-ink/85 px-2.5 py-1 text-xs font-bold text-gold-bright">
              <Coins className="h-3.5 w-3.5 text-gold" /> {totalGold}
              <span className="font-semibold text-emerald-300">
                (+{incomeDelta}/turn)
              </span>
            </span>
            <span className="flex items-center gap-1.5 rounded-sm border border-sea-mid/60 bg-ink/85 px-2.5 py-1 text-xs font-bold text-parchment">
              <Users className="h-3.5 w-3.5 text-sky-300" /> {totalPop}
            </span>
            <span className="rounded-sm border border-sea-mid/60 bg-ink/85 px-2.5 py-1 text-xs font-bold text-parchment">
              {myTerritories.length}/{winTarget} pulau
              <span className="ml-1 text-[10px] font-semibold text-gold uppercase">
                {state.sessionMode === "quick" ? "Quick" : "Epic"}
              </span>
            </span>
            <span className="rounded-sm border border-sea-mid/60 bg-ink/85 px-2.5 py-1 text-xs font-semibold text-parchment-dim">
              Tahun {state.turn}
              {mode === "online" && roomCode ? ` · ${roomCode}` : ""}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <span className="flex items-center gap-1 rounded-sm border border-amber-400/60 bg-amber-950/70 px-2.5 py-1 text-xs font-bold text-amber-200">
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            {state.ap}/{state.maxAp} Aksi
          </span>
          <span
            className={`rounded-sm border px-2.5 py-1 text-xs font-bold ${
              isMyTurn
                ? "border-gold bg-gold/20 text-gold-bright"
                : "border-sea-mid bg-ink/85 text-parchment-dim"
            }`}
          >
            {aiThinking ? `AI ${active?.name} bergerak…` : `Giliran: ${active?.name}`}
          </span>
          <button
            type="button"
            disabled={!canUndo}
            onClick={undo}
            className="rounded-sm border border-sea-mid/60 bg-ink/85 p-1.5 text-parchment-dim hover:text-parchment disabled:opacity-35"
            title="Undo aksi terakhir"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowHelp(true)}
            className="rounded-sm border border-sea-mid/60 bg-ink/85 p-1.5 text-parchment-dim hover:text-parchment"
            title="Cara Main"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.muted = !muted;
              setMuted(sfx.muted);
            }}
            className="rounded-sm border border-sea-mid/60 bg-ink/85 p-1.5 text-parchment-dim hover:text-parchment"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={reset}
            className="rounded-sm border border-sea-mid/60 bg-ink/85 px-2.5 py-1 text-xs text-parchment-dim hover:text-parchment"
          >
            Keluar
          </button>
        </div>
      </header>

      {/* Guide + Threat + Toasts under header */}
      <div className="pointer-events-none fixed inset-x-0 top-14 z-30 flex flex-col items-center gap-2 px-4">
        <GuideBanner />

        {threat && threat.odds !== "low" && isMyTurn && (
          <div className="pointer-events-auto anim-fade-up flex max-w-xl items-center gap-2 rounded-sm border border-red-400/70 bg-[#3a1014]/95 px-3 py-1.5 text-xs text-parchment shadow-xl">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-400" />
            <span>
              Ancaman: <strong className="text-red-300">{threat.attackerName}</strong>{" "}
              siap menyerang{" "}
              <strong className="text-gold-bright">{threat.targetName}</strong>
              {threat.odds === "high" ? " (bahaya tinggi)" : " (seimbang)"}
            </span>
          </div>
        )}

        {toasts.length > 0 && (
          <div className="pointer-events-none flex flex-col items-center gap-1">
            {toasts.slice(-3).map((t) => (
              <div
                key={t.id}
                className="anim-fade-up rounded-sm border border-gold/40 bg-ink/90 px-3 py-1 text-[11px] font-semibold text-parchment shadow-lg"
              >
                {t.text}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom-Left portrait */}
      {me && meChar && (
        <div className="fixed bottom-4 left-4 z-30 hidden w-64 flex-col gap-2 rounded-sm border-2 border-gold/60 bg-ink/92 p-2.5 shadow-2xl backdrop-blur-md md:flex">
          <div className="flex items-center gap-3">
            <KingPortrait
              characterId={me.characterId}
              avatarDataUrl={me.avatarDataUrl}
              size={64}
            />
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-widest text-gold uppercase">
                {meChar.title}
              </p>
              <p className="font-display truncate text-lg leading-tight font-bold text-parchment">
                {me.name}
              </p>
              <p className="mt-0.5 text-[10px] text-parchment-dim">
                <strong className="text-gold-bright">{meChar.traitName}</strong>
              </p>
            </div>
          </div>

          {selT && (
            <div className="rounded-xs border border-sea-mid/50 bg-ink-soft/80 px-2 py-1.5 text-[11px] text-parchment-dim">
              <div className="flex justify-between font-bold text-parchment">
                <span>{selT.name}</span>
                <span className="text-gold">
                  {selT.gold}g · Loyal {selT.loyalty}% · Korupsi {selT.corruption}%
                </span>
              </div>
              {selT.ownerId === me.id && selT.loyalty < 35 && (
                <p className="mt-0.5 text-[10px] font-bold text-red-400">
                  ⚠ Rawan berontak — Bantu Rakyat / Berantas Koruptor
                </p>
              )}
              <p className="mt-0.5 text-[10px]">
                Inf {selT.army.infantry} · Kav {selT.army.cavalry} · Pmh{" "}
                {selT.army.archer} · Api {selT.army.fireArcher} · Pocong{" "}
                {selT.army.pocong}
              </p>
            </div>
          )}

          <EventLog events={lastEvents} />
        </div>
      )}

      <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-3 md:pl-72 lg:pr-44">
        <BottomCommandDock
          state={state}
          localPlayerId={localPlayerId}
          selected={selected}
          canAct={isMyTurn && !showPass}
        />
      </div>

      <div className="fixed right-4 bottom-4 z-30 hidden flex-col items-stretch gap-2 lg:flex">
        <button
          type="button"
          disabled={!canUndo}
          onClick={undo}
          className="flex items-center justify-center gap-2 rounded-sm border border-gold/50 bg-ink/90 px-4 py-2 text-xs font-bold text-parchment hover:border-gold disabled:opacity-35"
        >
          <Undo2 className="h-3.5 w-3.5" /> Undo
        </button>
        <button
          type="button"
          disabled={!isMyTurn || Boolean(state.winnerId)}
          onClick={() => dispatch({ type: "endTurn", playerId: localPlayerId })}
          className="flex items-center gap-2 rounded-sm border-2 border-emerald-300/80 bg-gradient-to-b from-emerald-500 to-emerald-700 px-5 py-3.5 text-sm font-bold tracking-wider text-white uppercase shadow-2xl transition hover:brightness-110 disabled:opacity-40"
        >
          <FastForward className="h-4 w-4" />
          Akhiri Turn
        </button>
      </div>
    </div>
  );
}
