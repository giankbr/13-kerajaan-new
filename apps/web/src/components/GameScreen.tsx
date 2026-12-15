import { CHARACTERS, type TerritoryId } from "@13k/engine";
import { Coins, Crown, FastForward, Users, Volume2, VolumeX } from "lucide-react";
import { useState } from "react";
import { sfx } from "../lib/sfx";
import { Archipelago3D } from "../scene/Archipelago3D";
import { useGameStore } from "../store/gameStore";
import { BattleModal } from "./BattleModal";
import { BottomCommandDock } from "./BottomCommandDock";
import { EventLog } from "./EventLog";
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
  const lastBattle = useGameStore((s) => s.lastBattle);
  const dismissBattle = useGameStore((s) => s.dismissBattle);
  const selectTerritory = useGameStore((s) => s.selectTerritory);
  const setAttackFrom = useGameStore((s) => s.setAttackFrom);
  const setMoveFrom = useGameStore((s) => s.setMoveFrom);
  const dispatch = useGameStore((s) => s.dispatch);
  const lastEvents = useGameStore((s) => s.lastEvents);
  const showPass = useGameStore((s) => s.showPass);
  const mode = useGameStore((s) => s.mode);
  const roomCode = useGameStore((s) => s.roomCode);
  const reset = useGameStore((s) => s.reset);
  const [muted, setMuted] = useState(sfx.muted);

  if (!state || !localPlayerId) return null;

  const active = state.players.find((p) => p.id === state.activePlayerId);
  const me = state.players.find((p) => p.id === localPlayerId);
  const meChar = me ? CHARACTERS[me.characterId] : null;
  const isMyTurn = state.activePlayerId === localPlayerId;

  const myTerritories = Object.values(state.territories).filter(
    (t) => t.ownerId === localPlayerId,
  );
  const totalGold = myTerritories.reduce((s, t) => s + t.gold, 0);
  const totalPop = myTerritories.reduce((s, t) => s + t.population, 0);
  const selT = selected ? state.territories[selected] : null;

  const onSelect = (id: TerritoryId) => {
    if (attackFrom) {
      const from = state.territories[attackFrom];
      if (from.neighbors.includes(id) && state.territories[id].ownerId !== localPlayerId) {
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
      if (from.neighbors.includes(id) && state.territories[id].ownerId === localPlayerId) {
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
      {/* Full-bleed Low-Poly Chibi 3D Archipelago */}
      <Archipelago3D
        state={state}
        selected={selected}
        attackFrom={attackFrom}
        capturedFlash={capturedFlash}
        attackFx={attackFx}
        onSelect={onSelect}
      />

      {showPass && <PassOverlay />}
      {lastBattle && (
        <BattleModal battle={lastBattle} state={state} onClose={dismissBattle} />
      )}

      {/* Style-2 / Style-3 Top Resource HUD Bar */}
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
            </span>
            <span className="flex items-center gap-1.5 rounded-sm border border-sea-mid/60 bg-ink/85 px-2.5 py-1 text-xs font-bold text-parchment">
              <Users className="h-3.5 w-3.5 text-sky-300" /> {totalPop}
            </span>
            <span className="rounded-sm border border-sea-mid/60 bg-ink/85 px-2.5 py-1 text-xs font-bold text-parchment">
              Wilayah {myTerritories.length}/13
            </span>
            <span className="rounded-sm border border-sea-mid/60 bg-ink/85 px-2.5 py-1 text-xs font-semibold text-parchment-dim">
              Tahun {state.turn}
              {mode === "online" && roomCode ? ` · ${roomCode}` : ""}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <span
            className={`rounded-sm border px-2.5 py-1 text-xs font-bold ${
              isMyTurn
                ? "border-gold bg-gold/20 text-gold-bright"
                : "border-sea-mid bg-ink/85 text-parchment-dim"
            }`}
          >
            Giliran: {active?.name}
          </span>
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

      {/* Bottom-Left: King Portrait + Selected Island Stats (Style 3!) */}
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
                <span className="text-gold">{selT.gold}g · Loyal {selT.loyalty}%</span>
              </div>
              <p className="mt-0.5 text-[10px]">
                Inf {selT.army.infantry} · Kav {selT.army.cavalry} · Pmh {selT.army.archer} · Api{" "}
                {selT.army.fireArcher} · Pocong {selT.army.pocong} · Ilusi {selT.army.illusionist}
              </p>
            </div>
          )}

          <EventLog events={lastEvents} />
        </div>
      )}

      {/* Bottom-Center: Style-3 Interactive Skill & Unit Cards */}
      <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-3 md:pl-72 lg:pr-44">
        <BottomCommandDock
          state={state}
          localPlayerId={localPlayerId}
          selected={selected}
          canAct={isMyTurn && !showPass}
        />
      </div>

      {/* Bottom-Right: Big Style-2/3 "AKHIRI GILIRAN" Button */}
      <div className="fixed right-4 bottom-4 z-30 hidden lg:block">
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
