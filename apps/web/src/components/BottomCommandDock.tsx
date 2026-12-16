import {
  BUILD_COST,
  POLITICS_COST,
  REGULAR_UNITS,
  SPECIAL_UNITS,
  UNIT_COST,
  UNIT_LABEL,
  previewAttack,
  totalTroops,
  type BuildingType,
  type GameState,
  type PoliticsType,
  type TerritoryId,
} from "@13k/engine";
import {
  Compass,
  Flame,
  Ghost,
  Hammer,
  Handshake,
  Shield,
  Sparkles,
  Swords,
} from "lucide-react";
import { useState } from "react";
import { useGameStore } from "../store/gameStore";

type DockTab = "military" | "special" | "politics" | "build" | "war";

const BUILDS: Array<{ id: BuildingType; label: string; desc: string }> = [
  { id: "market", label: "Pasar", desc: "+16g / giliran" },
  { id: "barracks", label: "Barak", desc: "+4 maks rekrut" },
  { id: "wall", label: "Tembok", desc: "+12% bertahan" },
];

const POLITICS: Array<{ kind: PoliticsType; label: string; desc: string; needsTarget: boolean }> = [
  { kind: "helpPoor", label: "Bantu Rakyat", desc: "+Loyal & rakyat", needsTarget: false },
  { kind: "gossip", label: "Sebar Gosip", desc: "-Loyal musuh", needsTarget: true },
  { kind: "sabotage", label: "Sabotase", desc: "Curi emas & tembok", needsTarget: true },
  { kind: "gift", label: "Kirim Hadiah", desc: "Lengah musuh", needsTarget: true },
  { kind: "bribe", label: "Pengkhianat", desc: "Tarik prajurit", needsTarget: true },
];

interface Props {
  state: GameState;
  localPlayerId: string;
  selected: TerritoryId | null;
  canAct: boolean;
}

export function BottomCommandDock({ state, localPlayerId, selected, canAct }: Props) {
  const dispatch = useGameStore((s) => s.dispatch);
  const attackFrom = useGameStore((s) => s.attackFrom);
  const moveFrom = useGameStore((s) => s.moveFrom);
  const setAttackFrom = useGameStore((s) => s.setAttackFrom);
  const setMoveFrom = useGameStore((s) => s.setMoveFrom);
  const lastError = useGameStore((s) => s.lastError);
  const clearError = useGameStore((s) => s.clearError);

  const [tab, setTab] = useState<DockTab>("military");
  const [polTarget, setPolTarget] = useState<TerritoryId | "">("");

  const t = selected ? state.territories[selected] : null;
  const owned = t?.ownerId === localPlayerId;
  const active = state.activePlayerId === localPlayerId;
  const blocked = !canAct || !active || state.ap <= 0 || !owned || !t;

  const enemyTargets = Object.values(state.territories).filter(
    (x) => x.ownerId !== localPlayerId,
  );

  // Quick-Attack Preview: if player clicks a neighboring enemy/neutral island, find their strongest adjacent staging island!
  const quickStaging =
    t && !owned && active && state.ap > 0
      ? t.neighbors
          .map((nid) => state.territories[nid])
          .filter((nt) => nt.ownerId === localPlayerId && totalTroops(nt.army) > 0)
          .sort((a, b) => totalTroops(b.army) - totalTroops(a.army))[0] ?? null
      : null;
  const quickPreview =
    quickStaging && t ? previewAttack(state, quickStaging.id, t.id) : null;

  return (
    <div className="flex flex-col items-center gap-2">
      {/* Smart 1-Click Attack Preview Bar */}
      {quickStaging && quickPreview && t && !attackFrom && (
        <div className="anim-fade-up flex flex-wrap items-center justify-center gap-3 rounded-sm border-2 border-red-400/80 bg-[#2b0f12]/95 px-3.5 py-2 text-xs text-parchment shadow-2xl">
          <span>
            Serang <strong className="text-gold-bright">{t.name}</strong> dari{" "}
            <strong>{quickStaging.name}</strong> · Kekuatan{" "}
            <strong className="text-gold">{quickPreview.atkStrength}</strong> vs{" "}
            <strong className="text-red-300">{quickPreview.defStrength}</strong>
          </span>
          <span
            className={`rounded-xs px-1.5 py-0.5 text-[10px] font-bold uppercase ${
              quickPreview.odds === "high"
                ? "bg-emerald-600/80 text-white"
                : quickPreview.odds === "even"
                  ? "bg-amber-600/80 text-white"
                  : "bg-red-700/80 text-white"
            }`}
          >
            {quickPreview.odds === "high"
              ? "Peluang Tinggi"
              : quickPreview.odds === "even"
                ? "Seimbang"
                : "Berisiko"}
          </span>
          <button
            type="button"
            onClick={() =>
              dispatch({
                type: "attack",
                playerId: localPlayerId,
                fromId: quickStaging.id,
                toId: t.id,
              })
            }
            className="flex items-center gap-1 rounded-xs bg-red-600 px-3 py-1 font-bold text-white hover:bg-red-500"
          >
            <Swords className="h-3.5 w-3.5" /> Serang Sekarang!
          </button>
        </div>
      )}

      {/* Error / Mode Banner */}
      {(lastError || attackFrom || moveFrom) && (
        <div className="flex items-center gap-3 rounded-sm border border-gold/60 bg-ink/95 px-3 py-1 text-xs text-parchment shadow-lg">
          {lastError ? (
            <>
              <span className="text-amber-300">{lastError}</span>
              <button type="button" onClick={clearError} className="text-gold underline">
                tutup
              </button>
            </>
          ) : attackFrom ? (
            <>
              <span>
                Serang dari <strong className="text-gold">{state.territories[attackFrom].name}</strong> — klik pulau tetangga musuh/netral!
              </span>
              <button type="button" onClick={() => setAttackFrom(null)} className="text-ember underline">
                batal
              </button>
            </>
          ) : (
            <>
              <span>
                Pindah dari <strong className="text-gold">{state.territories[moveFrom!].name}</strong> — klik pulau tetangga milikmu!
              </span>
              <button type="button" onClick={() => setMoveFrom(null)} className="text-ember underline">
                batal
              </button>
            </>
          )}
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex flex-wrap items-center justify-center gap-1 rounded-sm border border-gold/40 bg-ink/90 p-1 shadow-xl backdrop-blur-md">
        {(
          [
            { k: "military", label: "Militer", Icon: Shield },
            { k: "special", label: "Pasukan Khusus", Icon: Ghost },
            { k: "politics", label: "Politik", Icon: Handshake },
            { k: "build", label: "Bangun", Icon: Hammer },
            { k: "war", label: "Perang & Buru", Icon: Swords },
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
            className={`flex items-center gap-1.5 rounded-xs px-2.5 py-1 text-xs font-bold tracking-wide transition ${
              tab === k
                ? "bg-gold text-ink shadow"
                : "text-parchment-dim hover:bg-ink-soft hover:text-parchment"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}

        {tab === "politics" && (
          <select
            value={polTarget}
            onChange={(e) => setPolTarget(e.target.value as TerritoryId)}
            className="ml-1 rounded-xs border border-gold/40 bg-ink-soft px-2 py-1 text-xs text-parchment"
          >
            <option value="">Target musuh…</option>
            {enemyTargets.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} (L{x.loyalty}%)
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          disabled={!active || Boolean(state.winnerId)}
          onClick={() => dispatch({ type: "endTurn", playerId: localPlayerId })}
          className="ml-1 rounded-xs bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white lg:hidden disabled:opacity-40"
        >
          Akhiri Turn »
        </button>
      </div>

      {/* Style-3 Horizontal Skill / Unit Cards */}
      <div className="flex max-w-[92vw] gap-2 overflow-x-auto pb-1">
        {tab === "military" &&
          REGULAR_UNITS.map((u) => {
            const batch = u === "fireArcher" ? 2 : 3;
            const cost = UNIT_COST[u] * batch;
            return (
              <button
                key={u}
                type="button"
                disabled={blocked}
                onClick={() =>
                  selected &&
                  dispatch({
                    type: "recruit",
                    playerId: localPlayerId,
                    territoryId: selected,
                    unit: u,
                    amount: batch,
                  })
                }
                className="group flex w-32 shrink-0 flex-col justify-between rounded-sm border-2 border-gold/50 bg-gradient-to-b from-[#173042] to-[#0c1a26] p-2.5 text-left shadow-xl transition hover:-translate-y-1 hover:border-gold disabled:opacity-45"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-wider text-gold uppercase">
                    +{batch} Unit
                  </span>
                  {u === "fireArcher" ? (
                    <Flame className="h-4 w-4 text-orange-400" />
                  ) : (
                    <Shield className="h-4 w-4 text-sky-300" />
                  )}
                </div>
                <p className="font-display mt-1 text-base leading-tight font-bold text-parchment">
                  {UNIT_LABEL[u]}
                </p>
                <div className="mt-2 flex items-center justify-between border-t border-gold/20 pt-1 text-[11px]">
                  <span className="text-parchment-dim">Stok: {t ? t.army[u] : 0}</span>
                  <span className="font-bold text-gold-bright">{cost}g</span>
                </div>
              </button>
            );
          })}

        {tab === "special" &&
          SPECIAL_UNITS.map((u) => {
            const cost = UNIT_COST[u];
            const desc =
              u === "pocong"
                ? "Teror musuh -25%"
                : u === "illusionist"
                  ? "Aura sihir ungu"
                  : u === "cheerleader"
                    ? "Moral pasukan +"
                    : "Umpan penyerap";
            return (
              <button
                key={u}
                type="button"
                disabled={blocked}
                onClick={() =>
                  selected &&
                  dispatch({
                    type: "special",
                    playerId: localPlayerId,
                    territoryId: selected,
                    unit: u,
                    amount: 1,
                  })
                }
                className="group flex w-34 shrink-0 flex-col justify-between rounded-sm border-2 border-purple-400/60 bg-gradient-to-b from-[#2b1846] to-[#120b21] p-2.5 text-left shadow-xl transition hover:-translate-y-1 hover:border-gold disabled:opacity-45"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-wider text-purple-300 uppercase">
                    Khusus
                  </span>
                  {u === "pocong" ? (
                    <Ghost className="h-4 w-4 text-parchment" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-purple-300" />
                  )}
                </div>
                <p className="font-display mt-1 text-base leading-tight font-bold text-parchment">
                  {UNIT_LABEL[u]}
                </p>
                <p className="text-[10px] text-purple-200/80">{desc}</p>
                <div className="mt-1.5 flex items-center justify-between border-t border-purple-400/20 pt-1 text-[11px]">
                  <span className="text-parchment-dim">Stok: {t ? t.army[u] : 0}</span>
                  <span className="font-bold text-gold-bright">{cost}g</span>
                </div>
              </button>
            );
          })}

        {tab === "politics" &&
          POLITICS.map((p) => (
            <button
              key={p.kind}
              type="button"
              disabled={blocked || (p.needsTarget && !polTarget)}
              onClick={() =>
                selected &&
                dispatch({
                  type: "politics",
                  playerId: localPlayerId,
                  territoryId: selected,
                  kind: p.kind,
                  targetId: p.needsTarget ? (polTarget as TerritoryId) : undefined,
                })
              }
              className="flex w-32 shrink-0 flex-col justify-between rounded-sm border-2 border-teal-400/50 bg-gradient-to-b from-[#133840] to-[#0a1c22] p-2.5 text-left shadow-xl transition hover:-translate-y-1 hover:border-gold disabled:opacity-45"
            >
              <span className="text-[10px] font-bold tracking-wider text-teal-300 uppercase">
                Politik
              </span>
              <p className="font-display mt-1 text-base leading-tight font-bold text-parchment">
                {p.label}
              </p>
              <p className="text-[10px] text-parchment-dim">{p.desc}</p>
              <div className="mt-1.5 flex justify-end border-t border-teal-400/20 pt-1 text-[11px] font-bold text-gold-bright">
                {POLITICS_COST[p.kind]}g
              </div>
            </button>
          ))}

        {tab === "build" && (
          <>
            {BUILDS.map((b) => {
              const lv = t ? t.buildings[b.id] : 0;
              const cost = BUILD_COST[b.id] * (lv + 1);
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={blocked || lv >= 3}
                  onClick={() =>
                    selected &&
                    dispatch({
                      type: "build",
                      playerId: localPlayerId,
                      territoryId: selected,
                      building: b.id,
                    })
                  }
                  className="flex w-32 shrink-0 flex-col justify-between rounded-sm border-2 border-amber-500/50 bg-gradient-to-b from-[#332615] to-[#1a130b] p-2.5 text-left shadow-xl transition hover:-translate-y-1 hover:border-gold disabled:opacity-45"
                >
                  <span className="text-[10px] font-bold text-amber-300 uppercase">
                    Lv {lv} → {Math.min(3, lv + 1)}
                  </span>
                  <p className="font-display mt-1 text-base font-bold text-parchment">
                    {b.label}
                  </p>
                  <p className="text-[10px] text-parchment-dim">{b.desc}</p>
                  <div className="mt-1.5 flex justify-end border-t border-amber-500/20 pt-1 text-[11px] font-bold text-gold-bright">
                    {lv >= 3 ? "MAX" : `${cost}g`}
                  </div>
                </button>
              );
            })}
            <button
              type="button"
              disabled={blocked || !t || t.corruption <= 0}
              onClick={() =>
                selected &&
                dispatch({
                  type: "build",
                  playerId: localPlayerId,
                  territoryId: selected,
                  building: "antiCorruption",
                })
              }
              className="flex w-36 shrink-0 flex-col justify-between rounded-sm border-2 border-amber-400/70 bg-gradient-to-b from-[#452412] to-[#1f1008] p-2.5 text-left shadow-xl transition hover:-translate-y-1 hover:border-gold disabled:opacity-45"
            >
              <span className="text-[10px] font-bold text-amber-300 uppercase">
                Korupsi {t?.corruption ?? 0}%
              </span>
              <p className="font-display mt-1 text-base leading-tight font-bold text-parchment">
                Berantas Koruptor
              </p>
              <p className="text-[10px] text-parchment-dim">−10% korupsi, +loyal</p>
              <div className="mt-1.5 flex justify-end border-t border-amber-400/20 pt-1 text-[11px] font-bold text-gold-bright">
                {BUILD_COST.antiCorruption}g
              </div>
            </button>
          </>
        )}

        {tab === "war" && (
          <>
            <button
              type="button"
              disabled={blocked}
              onClick={() => selected && owned && setAttackFrom(selected)}
              className="flex w-36 shrink-0 flex-col justify-between rounded-sm border-2 border-red-500/70 bg-gradient-to-b from-[#4a1616] to-[#210a0a] p-2.5 text-left shadow-xl transition hover:-translate-y-1 hover:border-gold disabled:opacity-45"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-red-300 uppercase">Serang</span>
                <Swords className="h-4 w-4 text-red-400" />
              </div>
              <p className="font-display mt-1 text-base font-bold text-parchment">
                Serang Pulau
              </p>
              <p className="text-[10px] text-parchment-dim">Pilih target tetangga</p>
            </button>

            <button
              type="button"
              disabled={blocked}
              onClick={() => selected && owned && setMoveFrom(selected)}
              className="flex w-36 shrink-0 flex-col justify-between rounded-sm border-2 border-sky-400/60 bg-gradient-to-b from-[#16344a] to-[#0a1824] p-2.5 text-left shadow-xl transition hover:-translate-y-1 hover:border-gold disabled:opacity-45"
            >
              <span className="text-[10px] font-bold text-sky-300 uppercase">Formasi</span>
              <p className="font-display mt-1 text-base font-bold text-parchment">
                Pindah Pasukan
              </p>
              <p className="text-[10px] text-parchment-dim">Ke pulau sendiri</p>
            </button>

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
              className="flex w-36 shrink-0 flex-col justify-between rounded-sm border-2 border-emerald-400/60 bg-gradient-to-b from-[#143d2c] to-[#091e15] p-2.5 text-left shadow-xl transition hover:-translate-y-1 hover:border-gold disabled:opacity-45"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-emerald-300 uppercase">Gratis</span>
                <Compass className="h-4 w-4 text-emerald-300" />
              </div>
              <p className="font-display mt-1 text-base font-bold text-parchment">
                Perburuan
              </p>
              <p className="text-[10px] text-parchment-dim">Cari emas & rakyat</p>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
