import {
  CHARACTERS,
  bestStagingFor,
  previewAttack,
  totalTroops,
  type GameState,
  type TerritoryId,
} from "@13k/engine";
import { Swords, X } from "lucide-react";
import { KingPortrait } from "../components/KingPortrait";
import { useGameStore } from "../store/gameStore";

const ODDS = {
  high: { label: "Peluang tinggi", cls: "bg-emerald-500/90" },
  even: { label: "Seimbang", cls: "bg-amber-500/90" },
  low: { label: "Berisiko", cls: "bg-red-600/90" },
} as const;

export function SiegePanel({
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
  const t = state.territories[territoryId];
  const owner = state.players.find((p) => p.id === t.ownerId);
  const staging = bestStagingFor(state, meId, territoryId);
  const preview = staging ? previewAttack(state, staging, territoryId) : null;
  const myTurn = state.activePlayerId === meId;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="siege-title" className="panel anim-banner w-full max-w-md overflow-hidden rounded-2xl">
        <div className="flex items-center gap-4 border-b border-white/10 p-5">
          <KingPortrait characterId={owner?.characterId ?? territoryId} size={64} />
          <div className="flex-1">
            <p className="eyebrow text-red-300">Gerbang Keraton</p>
            <h2 id="siege-title" className="font-display text-3xl leading-tight font-black">{t.name}</h2>
            <p className="text-sm text-parchment-dim">
              {owner ? `Dikuasai ${owner.name}` : "Tanah tak bertuan, dijaga laskar setempat"}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" autoFocus className="self-start rounded-lg p-1.5 text-parchment-dim hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <dl className="tabular grid grid-cols-3 gap-2 text-center text-sm">
            <div className="rounded-lg bg-white/5 p-2">
              <dt className="eyebrow text-parchment-dim">Prajurit</dt>
              <dd className="font-display text-2xl font-black">{totalTroops(t.army)}</dd>
            </div>
            <div className="rounded-lg bg-white/5 p-2">
              <dt className="eyebrow text-parchment-dim">Tembok</dt>
              <dd className="font-display text-2xl font-black">Lv {t.buildings.wall}</dd>
            </div>
            <div className="rounded-lg bg-white/5 p-2">
              <dt className="eyebrow text-parchment-dim">Loyalitas</dt>
              <dd className="font-display text-2xl font-black">{t.loyalty}%</dd>
            </div>
          </dl>

          {owner && <p className="text-sm text-parchment-dim italic">“{CHARACTERS[owner.characterId].quote}”</p>}

          {!staging ? (
            <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">
              Pasukanmu terlalu jauh. Serbuan harus dilancarkan dari pulau tetangga milikmu yang punya prajurit.
            </p>
          ) : (
            preview && (
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <div className="flex items-center justify-between text-sm">
                  <span>
                    Dari <b>{state.territories[staging].name}</b>
                  </span>
                  <span className={`rounded-md px-2 py-0.5 text-xs font-bold text-white ${ODDS[preview.odds].cls}`}>
                    {ODDS[preview.odds].label}
                  </span>
                </div>
                <div className="tabular mt-2 flex items-center gap-2 text-sm">
                  <b className="text-gold-bright">{preview.atkStrength}</b>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-red-500/60">
                    <div
                      className="h-full bg-gold"
                      style={{ width: `${(preview.atkStrength / Math.max(0.1, preview.atkStrength + preview.defStrength)) * 100}%` }}
                    />
                  </div>
                  <b className="text-red-300">{preview.defStrength}</b>
                </div>
              </div>
            )
          )}

          {lastError && <p className="text-sm text-red-300">{lastError}</p>}

          <button
            type="button"
            disabled={!staging || !myTurn || state.ap <= 0}
            onClick={() => {
              if (!staging) return;
              dispatch({ type: "attack", playerId: meId, fromId: staging, toId: territoryId });
              onClose();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3 text-base font-bold text-white transition hover:bg-red-500 disabled:opacity-40"
          >
            <Swords className="h-5 w-5" /> Serbu! <span className="font-normal opacity-80">(1 titah)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
