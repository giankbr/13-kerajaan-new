import {
  BUILD_COST,
  POLITICS_COST,
  REGULAR_UNITS,
  SPECIAL_UNITS,
  UNIT_COST,
  UNIT_LABEL,
  totalTroops,
  type BuildingType,
  type GameState,
  type PoliticsType,
  type TerritoryId,
} from "@13k/engine";
import { Coins, Crown, Hammer, Handshake, Map as MapIcon, Shield, Sparkles, Users, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useGameStore } from "../store/gameStore";

type Tab = "army" | "special" | "build" | "people" | "realm";

const BUILDS: Array<{ id: BuildingType; label: string; desc: string }> = [
  { id: "market", label: "Pasar", desc: "+16 emas setiap hari" },
  { id: "barracks", label: "Barak", desc: "+4 batas rekrut" },
  { id: "wall", label: "Tembok", desc: "+pertahanan, tahan bajak laut" },
];

const INTRIGUE: Array<{ kind: PoliticsType; label: string; desc: string }> = [
  { kind: "gossip", label: "Sebar Gosip", desc: "Turunkan loyalitas target" },
  { kind: "sabotage", label: "Sabotase", desc: "Curi emas, rusak tembok" },
  { kind: "gift", label: "Kirim Hadiah", desc: "Penjaga target lengah" },
  { kind: "bribe", label: "Rekrut Pengkhianat", desc: "Tarik prajurit target" },
];

const SPECIAL_DESC: Record<string, string> = {
  pocong: "Teror: musuh −25% kekuatan",
  illusionist: "Sihir pengecoh pasukan",
  cheerleader: "Semangat tempur pasukan",
  scarecrow: "Umpan penyerap serangan",
};

function Meter({ label, value, tone }: { label: string; value: number; tone: "good" | "bad" }) {
  const color =
    tone === "good"
      ? value >= 60
        ? "bg-emerald-400"
        : value >= 35
          ? "bg-amber-400"
          : "bg-red-500"
      : value >= 35
        ? "bg-red-500"
        : value >= 20
          ? "bg-amber-400"
          : "bg-emerald-400";
  return (
    <div>
      <div className="flex justify-between text-[11px] text-parchment-dim">
        <span>{label}</span>
        <span className="tabular font-bold text-parchment">{value}%</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, value)}%` }} />
      </div>
    </div>
  );
}

function Card({
  title,
  desc,
  cost,
  disabled,
  onClick,
  badge,
}: {
  title: string;
  desc: string;
  cost?: string;
  disabled?: boolean;
  onClick: () => void;
  badge?: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="group flex flex-col rounded-xl border border-white/10 bg-white/[0.04] p-3 text-left transition hover:-translate-y-0.5 hover:border-gold/60 hover:bg-white/[0.07] disabled:pointer-events-none disabled:opacity-40"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-display text-[17px] leading-tight font-extrabold text-parchment">{title}</span>
        {badge}
      </div>
      <span className="mt-1 text-xs text-parchment-dim">{desc}</span>
      {cost && <span className="tabular mt-2 text-sm font-bold text-gold-bright">{cost}</span>}
    </button>
  );
}

export function CourtPanel({
  state,
  meId,
  territoryId,
  onClose,
}: {
  state: GameState;
  meId: string;
  territoryId: TerritoryId;
  onClose: () => void;
}) {
  const dispatch = useGameStore((s) => s.dispatch);
  const lastError = useGameStore((s) => s.lastError);
  const [tab, setTab] = useState<Tab>("army");
  const [target, setTarget] = useState<TerritoryId | "">("");
  const t = state.territories[territoryId];
  const myTurn = state.activePlayerId === meId;
  const can = myTurn && state.ap > 0 && t.ownerId === meId;
  const maxRecruit = 10 + t.buildings.barracks * 4;

  const tabs: Array<{ k: Tab; label: string; Icon: typeof Shield }> = [
    { k: "army", label: "Pasukan", Icon: Shield },
    { k: "special", label: "Khusus", Icon: Sparkles },
    { k: "build", label: "Bangun", Icon: Hammer },
    { k: "people", label: "Rakyat & Intrik", Icon: Handshake },
    { k: "realm", label: "Wilayah", Icon: MapIcon },
  ];

  const enemies = Object.values(state.territories).filter((x) => x.ownerId !== meId);
  const ownNeighbors = t.neighbors.filter((n) => state.territories[n].ownerId === meId);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
      <div role="dialog" aria-modal="true" aria-labelledby="court-title" className="panel anim-banner flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl">
        {/* Header */}
        <div className="flex items-start gap-4 border-b border-white/10 p-5">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gold/15 text-gold">
            <Crown className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="eyebrow text-gold">Balairung Keraton</p>
            <h2 id="court-title" className="font-display text-3xl leading-tight font-black text-parchment">{t.name}</h2>
            <p className="tabular mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-parchment-dim">
              <span className="flex items-center gap-1">
                <Coins className="h-4 w-4 text-gold" /> <b className="text-parchment">{t.gold}</b> emas
              </span>
              <span className="flex items-center gap-1">
                <Users className="h-4 w-4 text-sky-300" /> <b className="text-parchment">{t.population}</b> rakyat
              </span>
              <span className="flex items-center gap-1">
                <Shield className="h-4 w-4 text-emerald-300" /> <b className="text-parchment">{totalTroops(t.army)}</b> prajurit
              </span>
            </p>
          </div>
          <div className="text-right">
            <p className="eyebrow text-parchment-dim">Titah hari ini</p>
            <p className="font-display tabular text-3xl font-black text-gold-bright">{state.ap}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup Balairung" autoFocus className="rounded-lg p-1.5 text-parchment-dim hover:bg-white/10 hover:text-parchment">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 border-b border-white/10 px-5 py-3">
          <Meter label="Loyalitas" value={t.loyalty} tone="good" />
          <Meter label="Korupsi" value={t.corruption} tone="bad" />
        </div>

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-white/10 px-4 py-2">
          {tabs.map(({ k, label, Icon }) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                tab === k ? "bg-gold text-ink" : "text-parchment-dim hover:bg-white/10 hover:text-parchment"
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto p-5">
          {!myTurn && <p className="mb-3 text-sm text-amber-300">Malam hari — tunggu fajar untuk memberi titah.</p>}
          {myTurn && state.ap <= 0 && (
            <p className="mb-3 text-sm text-amber-300">Titah habis untuk hari ini. Jelajahi pulau, lalu istirahat untuk memulai hari baru.</p>
          )}
          {lastError && <p className="mb-3 text-sm text-red-300">{lastError}</p>}

          {tab === "army" && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {REGULAR_UNITS.map((u) => {
                const batch = Math.min(maxRecruit, u === "fireArcher" ? 3 : 5);
                return (
                  <Card
                    key={u}
                    title={UNIT_LABEL[u]}
                    desc={`Rekrut ${batch} · punya ${t.army[u]}`}
                    cost={`${UNIT_COST[u] * batch} emas`}
                    disabled={!can || t.gold < UNIT_COST[u] * batch}
                    onClick={() => dispatch({ type: "recruit", playerId: meId, territoryId, unit: u, amount: batch })}
                  />
                );
              })}
            </div>
          )}

          {tab === "special" && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {SPECIAL_UNITS.map((u) => (
                <Card
                  key={u}
                  title={UNIT_LABEL[u]}
                  desc={`${SPECIAL_DESC[u]} · punya ${t.army[u]}`}
                  cost={`${UNIT_COST[u]} emas`}
                  disabled={!can || t.gold < UNIT_COST[u]}
                  onClick={() => dispatch({ type: "special", playerId: meId, territoryId, unit: u, amount: 1 })}
                />
              ))}
            </div>
          )}

          {tab === "build" && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {BUILDS.map((b) => {
                const lv = t.buildings[b.id];
                const cost = BUILD_COST[b.id] * (lv + 1);
                return (
                  <Card
                    key={b.id}
                    title={b.label}
                    desc={b.desc}
                    badge={<span className="tabular rounded-md bg-white/10 px-1.5 py-0.5 text-[11px] font-bold">Lv {lv}</span>}
                    cost={lv >= 3 ? "Maksimal" : `${cost} emas`}
                    disabled={!can || lv >= 3 || t.gold < cost}
                    onClick={() => dispatch({ type: "build", playerId: meId, territoryId, building: b.id })}
                  />
                );
              })}
              <Card
                title="Berantas Koruptor"
                desc="Korupsi −10, loyalitas +8"
                cost={`${BUILD_COST.antiCorruption} emas`}
                disabled={!can || t.corruption <= 0 || t.gold < BUILD_COST.antiCorruption}
                onClick={() => dispatch({ type: "build", playerId: meId, territoryId, building: "antiCorruption" })}
              />
            </div>
          )}

          {tab === "people" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Card
                  title="Bantu Rakyat"
                  desc="Loyalitas +12, rakyat +20"
                  cost={`${POLITICS_COST.helpPoor} emas`}
                  disabled={!can || t.gold < POLITICS_COST.helpPoor}
                  onClick={() => dispatch({ type: "politics", playerId: meId, territoryId, kind: "helpPoor" })}
                />
                <Card
                  title="Perburuan"
                  desc="Cari emas & rakyat di hutan"
                  cost="Gratis"
                  disabled={!can}
                  onClick={() => dispatch({ type: "hunt", playerId: meId, territoryId })}
                />
              </div>
              <div>
                <label className="eyebrow text-parchment-dim" htmlFor="intrigue-target">
                  Target intrik
                </label>
                <select
                  id="intrigue-target"
                  value={target}
                  onChange={(e) => setTarget(e.target.value as TerritoryId)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-ink-soft px-3 py-2 text-sm text-parchment"
                >
                  <option value="">Pilih pulau lawan…</option>
                  {enemies.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name} — loyal {x.loyalty}%, {x.gold} emas
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {INTRIGUE.map((p) => (
                  <Card
                    key={p.kind}
                    title={p.label}
                    desc={p.desc}
                    cost={`${POLITICS_COST[p.kind]} emas`}
                    disabled={!can || !target || t.gold < POLITICS_COST[p.kind]}
                    onClick={() =>
                      target &&
                      dispatch({ type: "politics", playerId: meId, territoryId, kind: p.kind, targetId: target })
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {tab === "realm" && (
            <div className="space-y-3">
              <p className="text-sm text-parchment-dim">
                Pindahkan seluruh pasukan {t.name} ke pulau tetangga milikmu — siapkan serbuan dari garis depan.
              </p>
              {ownNeighbors.length === 0 && <p className="text-sm text-amber-300">Belum ada pulau tetangga milikmu.</p>}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {ownNeighbors.map((n) => (
                  <Card
                    key={n}
                    title={`→ ${state.territories[n].name}`}
                    desc={`Kirim ${totalTroops(t.army)} prajurit`}
                    disabled={!can || totalTroops(t.army) < 1}
                    onClick={() => dispatch({ type: "move", playerId: meId, fromId: territoryId, toId: n })}
                  />
                ))}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-parchment-dim">
                <p className="eyebrow mb-2 text-gold">Garnisun</p>
                <p className="tabular">
                  {[...REGULAR_UNITS, ...SPECIAL_UNITS]
                    .filter((u) => t.army[u] > 0)
                    .map((u) => `${UNIT_LABEL[u]} ${t.army[u]}`)
                    .join(" · ") || "Kosong"}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
