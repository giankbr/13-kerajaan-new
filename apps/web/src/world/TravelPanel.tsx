import { ALL_TERRITORY_IDS, type GameState, type TerritoryId } from "@13k/engine";
import { Anchor, Lock, X } from "lucide-react";
import { BIOMES, ISLANDS } from "./worldLayout";
import { useWorldStore } from "./worldStore";

/** Sailing menu at a dock: hop to the pier of any island you've already set foot on */
export function TravelPanel({ state, meId, from, onClose }: { state: GameState; meId: string; from: TerritoryId; onClose: () => void }) {
  const visited = useWorldStore((w) => w.rpg.visited);
  const travelTo = useWorldStore((w) => w.travelTo);
  const here = ISLANDS[from];

  const rows = ALL_TERRITORY_IDS.filter((id) => id !== from)
    .map((id) => ({ id, dist: Math.hypot(ISLANDS[id].cx - here.cx, ISLANDS[id].cz - here.cz) }))
    .sort((a, b) => a.dist - b.dist);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="travel-title" className="panel anim-banner flex max-h-[86vh] w-full max-w-md flex-col overflow-hidden rounded-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 p-5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-400/15 text-sky-300">
            <Anchor className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="eyebrow text-sky-300">Dermaga {state.territories[from].name}</p>
            <h2 id="travel-title" className="font-display text-2xl leading-tight font-black">
              Berlayar ke mana?
            </h2>
          </div>
          <button type="button" autoFocus onClick={onClose} aria-label="Tutup" className="self-start rounded-lg p-1.5 text-parchment-dim hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        <ul className="flex-1 space-y-1.5 overflow-y-auto p-3">
          {rows.map(({ id, dist }) => {
            const t = state.territories[id];
            const owner = state.players.find((p) => p.id === t.ownerId);
            const known = visited.includes(id);
            return (
              <li key={id}>
                <button
                  type="button"
                  disabled={!known}
                  onClick={() => travelTo(id)}
                  className="flex w-full items-center gap-3 rounded-xl border border-white/10 px-3 py-2.5 text-left transition hover:border-gold/60 hover:bg-white/[0.05] disabled:pointer-events-none disabled:opacity-45"
                >
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: owner?.color ?? "#8a96a3" }} />
                  <span className="min-w-0 flex-1">
                    <span className="font-display block text-lg leading-tight font-bold">{t.name}</span>
                    <span className="block truncate text-xs text-parchment-dim">
                      {known ? `${t.ownerId === meId ? "Wilayahmu" : owner ? owner.name : "Tak bertuan"} · ${BIOMES[id].label}` : "Belum pernah kamu datangi"}
                    </span>
                  </span>
                  {known ? <span className="tabular text-sm text-parchment-dim">{Math.round(dist)} m</span> : <Lock className="h-4 w-4 text-parchment-dim" />}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="border-t border-white/10 px-5 py-3 text-xs text-parchment-dim">
          Pelayaran memakan sedikit waktu hari ini. Pulau yang belum dijelajahi harus didatangi sendiri dulu.
        </p>
      </div>
    </div>
  );
}
