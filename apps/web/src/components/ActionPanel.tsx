import {
  BUILD_COST,
  POLITICS_COST,
  REGULAR_UNITS,
  SPECIAL_UNITS,
  UNIT_COST,
  UNIT_LABEL,
  type BuildingType,
  type GameState,
  type PoliticsType,
  type RegularUnitType,
  type SpecialUnitType,
  type TerritoryId,
} from "@13k/engine";
import {
  Compass,
  Flame,
  Ghost,
  Hammer,
  Handshake,
  Shield,
  Swords,
} from "lucide-react";
import { useState } from "react";
import { useGameStore } from "../store/gameStore";

const BUILDS: BuildingType[] = ["market", "barracks", "wall"];
const BUILD_LABEL: Record<BuildingType, string> = {
  market: "Pasar",
  barracks: "Barak",
  wall: "Tembok",
};

const POLITICS_META: Array<{ kind: PoliticsType; label: string; needsTarget: boolean }> = [
  { kind: "helpPoor", label: "Bantu Rakyat", needsTarget: false },
  { kind: "gossip", label: "Sebar Gosip", needsTarget: true },
  { kind: "sabotage", label: "Sabotase", needsTarget: true },
  { kind: "gift", label: "Kirim Hadiah", needsTarget: true },
  { kind: "bribe", label: "Rekrut Pengkhianat", needsTarget: true },
];

type Tab = "military" | "special" | "politics" | "build" | "hunt" | "war";

interface Props {
  state: GameState;
  localPlayerId: string;
  selected: TerritoryId | null;
  canAct: boolean;
}

export function ActionPanel({ state, localPlayerId, selected, canAct }: Props) {
  const dispatch = useGameStore((s) => s.dispatch);
  const attackFrom = useGameStore((s) => s.attackFrom);
  const moveFrom = useGameStore((s) => s.moveFrom);
  const setAttackFrom = useGameStore((s) => s.setAttackFrom);
  const setMoveFrom = useGameStore((s) => s.setMoveFrom);
  const lastError = useGameStore((s) => s.lastError);
  const clearError = useGameStore((s) => s.clearError);

  const [tab, setTab] = useState<Tab>("military");
  const [regUnit, setRegUnit] = useState<RegularUnitType>("infantry");
  const [specUnit, setSpecUnit] = useState<SpecialUnitType>("pocong");
  const [amount, setAmount] = useState(4);
  const [polTarget, setPolTarget] = useState<TerritoryId | "">("");

  const t = selected ? state.territories[selected] : null;
  const owned = t?.ownerId === localPlayerId;
  const active = state.activePlayerId === localPlayerId;
  const blocked = !canAct || !active || state.actionTaken || !owned || !t;

  const enemyTargets = Object.values(state.territories).filter(
    (x) => x.ownerId !== localPlayerId,
  );

  return (
    <aside className="flex flex-col gap-2.5 rounded-sm border border-gold/40 bg-ink/90 p-3.5 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between gap-2 border-b border-gold/20 pb-2">
        <div>
          <h2 className="font-display text-xl leading-none font-bold text-parchment">
            {t ? t.name : "Pilih Pulau"}
          </h2>
          {t && (
            <p className="mt-1 text-[11px] text-parchment-dim">
              {t.gold}g · {t.population} rakyat · Loyal {t.loyalty}% · Korupsi {t.corruption}%
            </p>
          )}
        </div>
        {state.actionTaken && active && (
          <span className="rounded-sm bg-gold/20 px-2 py-0.5 text-[10px] font-bold text-gold uppercase">
            Aksi selesai
          </span>
        )}
      </div>

      {t && (
        <div className="grid grid-cols-4 gap-1 rounded-sm bg-ink-soft/80 p-1.5 text-center text-[10px] text-parchment-dim">
          <span>Inf {t.army.infantry}</span>
          <span>Kav {t.army.cavalry}</span>
          <span>Pmh {t.army.archer}</span>
          <span className="text-amber-400">Api {t.army.fireArcher}</span>
          <span className="text-purple-300">Ilusi {t.army.illusionist}</span>
          <span className="text-pink-300">Smgt {t.army.cheerleader}</span>
          <span className="text-parchment">Pocong {t.army.pocong}</span>
          <span>Orng {t.army.scarecrow}</span>
        </div>
      )}

      {lastError && (
        <p className="rounded-sm bg-ember/25 px-2 py-1 text-xs text-amber-200">
          {lastError}{" "}
          <button type="button" className="underline" onClick={clearError}>
            tutup
          </button>
        </p>
      )}

      {/* Command Tabs */}
      <div className="grid grid-cols-3 gap-1">
        {(
          [
            { k: "military", label: "Militer", Icon: Shield },
            { k: "special", label: "Khusus", Icon: Ghost },
            { k: "politics", label: "Politik", Icon: Handshake },
            { k: "build", label: "Bangun", Icon: Hammer },
            { k: "hunt", label: "Buru", Icon: Compass },
            { k: "war", label: "Perang", Icon: Swords },
          ] as const
        ).map(({ k, label, Icon }) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setTab(k);
              if (k !== "war") {
                setAttackFrom(null);
                setMoveFrom(null);
              }
            }}
            className={`flex items-center justify-center gap-1 rounded-sm px-2 py-1.5 text-[11px] font-semibold transition ${
              tab === k
                ? "bg-gold text-ink"
                : "bg-ink-soft text-parchment-dim hover:text-parchment"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Military Tab */}
      {tab === "military" && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1">
            {REGULAR_UNITS.map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setRegUnit(u)}
                className={`rounded-sm px-2 py-1 text-xs ${
                  regUnit === u
                    ? "bg-sea-mid font-semibold text-parchment"
                    : "bg-ink-soft text-parchment-dim"
                }`}
              >
                {UNIT_LABEL[u]} ({UNIT_COST[u]}g)
              </button>
            ))}
          </div>
          <label className="flex items-center justify-between text-xs text-parchment-dim">
            <span>Jumlah</span>
            <input
              type="number"
              min={1}
              max={20}
              value={amount}
              onChange={(e) => setAmount(Math.max(1, Number(e.target.value) || 1))}
              className="w-16 rounded-sm border border-sea-mid bg-ink px-2 py-1 text-parchment"
            />
            <span className="text-gold">{UNIT_COST[regUnit] * amount}g</span>
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={blocked}
              onClick={() =>
                selected &&
                dispatch({
                  type: "recruit",
                  playerId: localPlayerId,
                  territoryId: selected,
                  unit: regUnit,
                  amount,
                })
              }
              className="rounded-sm bg-gold py-2 text-xs font-bold text-ink disabled:opacity-40"
            >
              Rekrut
            </button>
            <button
              type="button"
              disabled={blocked}
              onClick={() =>
                selected &&
                dispatch({
                  type: "train",
                  playerId: localPlayerId,
                  territoryId: selected,
                  unit: regUnit,
                  amount,
                })
              }
              className="rounded-sm border border-gold/50 py-2 text-xs font-bold text-parchment disabled:opacity-40"
            >
              Latih (+30%)
            </button>
          </div>
        </div>
      )}

      {/* Special Units Tab */}
      {tab === "special" && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1">
            {SPECIAL_UNITS.map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setSpecUnit(u)}
                className={`rounded-sm px-2 py-1.5 text-xs ${
                  specUnit === u
                    ? "bg-purple-900/70 font-semibold text-parchment ring-1 ring-purple-400"
                    : "bg-ink-soft text-parchment-dim"
                }`}
              >
                {UNIT_LABEL[u]} ({UNIT_COST[u]}g)
              </button>
            ))}
          </div>
          <p className="text-[11px] text-parchment-dim">
            {specUnit === "pocong"
              ? "Pocong: teror mental musuh (-25% pertahanan) & lompat di peta 3D!"
              : specUnit === "illusionist"
                ? "Ahli Ilusi: perkuat formasi & aura ungu di medan perang."
                : specUnit === "cheerleader"
                  ? "Penyemangat: dongkrak moral seluruh pasukan hingga +30%."
                  : "Orang-orangan: umpan murah penyerap serangan pertama."}
          </p>
          <button
            type="button"
            disabled={blocked}
            onClick={() =>
              selected &&
              dispatch({
                type: "special",
                playerId: localPlayerId,
                territoryId: selected,
                unit: specUnit,
                amount: 1,
              })
            }
            className="flex w-full items-center justify-center gap-1.5 rounded-sm bg-gold py-2 text-xs font-bold text-ink disabled:opacity-40"
          >
            <Flame className="h-3.5 w-3.5" />
            Panggil 1 {UNIT_LABEL[specUnit]} ({UNIT_COST[specUnit]}g)
          </button>
        </div>
      )}

      {/* Politics Tab */}
      {tab === "politics" && (
        <div className="space-y-1.5">
          <select
            value={polTarget}
            onChange={(e) => setPolTarget(e.target.value as TerritoryId)}
            className="w-full rounded-sm border border-sea-mid bg-ink px-2 py-1.5 text-xs text-parchment"
          >
            <option value="">-- Pilih wilayah target politik --</option>
            {enemyTargets.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} (Loyal {x.loyalty}%, {x.gold}g)
              </option>
            ))}
          </select>
          <div className="grid grid-cols-1 gap-1">
            {POLITICS_META.map(({ kind, label, needsTarget }) => (
              <button
                key={kind}
                type="button"
                disabled={blocked || (needsTarget && !polTarget)}
                onClick={() =>
                  selected &&
                  dispatch({
                    type: "politics",
                    playerId: localPlayerId,
                    territoryId: selected,
                    kind,
                    targetId: needsTarget ? (polTarget as TerritoryId) : undefined,
                  })
                }
                className="flex items-center justify-between rounded-sm border border-sea-mid/50 bg-ink-soft px-2.5 py-1.5 text-xs hover:border-gold/60 disabled:opacity-40"
              >
                <span>{label}</span>
                <span className="text-gold">{POLITICS_COST[kind]}g</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Build Tab */}
      {tab === "build" && t && (
        <div className="space-y-1.5">
          {BUILDS.map((b) => {
            const level = t.buildings[b];
            const cost = BUILD_COST[b] * (level + 1);
            return (
              <button
                key={b}
                type="button"
                disabled={blocked || level >= 3}
                onClick={() =>
                  dispatch({
                    type: "build",
                    playerId: localPlayerId,
                    territoryId: selected!,
                    building: b,
                  })
                }
                className="flex w-full items-center justify-between rounded-sm border border-sea-mid/50 bg-ink-soft px-3 py-1.5 text-xs hover:border-gold/60 disabled:opacity-40"
              >
                <span>
                  {BUILD_LABEL[b]} Lv{level} → {Math.min(3, level + 1)}
                </span>
                <span className="text-gold">{cost}g</span>
              </button>
            );
          })}
          <button
            type="button"
            disabled={blocked || t.corruption <= 0}
            onClick={() =>
              dispatch({
                type: "build",
                playerId: localPlayerId,
                territoryId: selected!,
                building: "antiCorruption",
              })
            }
            className="flex w-full items-center justify-between rounded-sm border border-amber-500/50 bg-amber-950/40 px-3 py-1.5 text-xs text-amber-200 hover:border-gold disabled:opacity-40"
          >
            <span>Berantas Koruptor (−10% korupsi)</span>
            <span className="text-gold">{BUILD_COST.antiCorruption}g</span>
          </button>
        </div>
      )}

      {/* Hunt Tab */}
      {tab === "hunt" && (
        <div className="space-y-2 text-xs text-parchment-dim">
          <p>
            Kirim ekspedisi berburu ke rimba sekitar untuk mendapatkan emas, pangan, dan
            menambah rakyat.
          </p>
          <button
            type="button"
            disabled={blocked}
            onClick={() =>
              selected &&
              dispatch({
                type: "hunt",
                playerId: localPlayerId,
                territoryId: selected,
              })
            }
            className="w-full rounded-sm bg-gold py-2 text-xs font-bold text-ink disabled:opacity-40"
          >
            Mulai Perburuan (Gratis)
          </button>
        </div>
      )}

      {/* War / Move Tab */}
      {tab === "war" && (
        <div className="space-y-2 text-xs text-parchment-dim">
          {!attackFrom && !moveFrom ? (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={blocked}
                onClick={() => selected && owned && setAttackFrom(selected)}
                className="rounded-sm bg-ember py-2 font-bold text-parchment disabled:opacity-40"
              >
                Serang Musuh
              </button>
              <button
                type="button"
                disabled={blocked}
                onClick={() => selected && owned && setMoveFrom(selected)}
                className="rounded-sm border border-gold/50 py-2 font-bold text-parchment disabled:opacity-40"
              >
                Pindah Pasukan
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <p className="text-parchment">
                {attackFrom
                  ? `Pangkalan serang: ${state.territories[attackFrom].name}. Klik pulau tetangga musuh/netral di peta 3D!`
                  : `Pindah dari: ${state.territories[moveFrom!].name}. Klik pulau tetangga milikmu!`}
              </p>
              <button
                type="button"
                onClick={() => {
                  setAttackFrom(null);
                  setMoveFrom(null);
                }}
                className="text-gold underline"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        disabled={!active || Boolean(state.winnerId)}
        onClick={() => dispatch({ type: "endTurn", playerId: localPlayerId })}
        className="mt-1 rounded-sm border border-gold/60 bg-gold/10 py-2 text-xs font-bold tracking-wider text-gold uppercase hover:bg-gold hover:text-ink disabled:opacity-40"
      >
        Akhiri Giliran
      </button>
    </aside>
  );
}
