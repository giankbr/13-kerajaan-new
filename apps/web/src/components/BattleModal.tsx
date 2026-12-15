import { CHARACTERS, type GameEvent, type GameState } from "@13k/engine";
import { Swords, Trophy, ShieldAlert } from "lucide-react";
import { KingPortrait } from "./KingPortrait";

type BattleEvent = Extract<GameEvent, { type: "battle" }>;

interface Props {
  battle: BattleEvent;
  state: GameState;
  onClose: () => void;
}

export function BattleModal({ battle, state, onClose }: Props) {
  const attacker = state.players.find((p) => p.id === battle.playerId);
  const defender = battle.defenderId
    ? state.players.find((p) => p.id === battle.defenderId)
    : null;
  const targetTerritory = state.territories[battle.toId];
  const atkChar = attacker ? CHARACTERS[attacker.characterId] : null;
  const defChar = defender ? CHARACTERS[defender.characterId] : CHARACTERS[battle.toId];

  const total = Math.max(1, battle.atkStrength + battle.defStrength);
  const atkPct = Math.round((battle.atkStrength / total) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 px-4 backdrop-blur-sm">
      <div className="anim-banner w-full max-w-lg rounded-sm border-2 border-gold/70 bg-ink-soft p-6 shadow-2xl">
        <div className="flex items-center justify-center gap-2 text-xs font-bold tracking-[0.3em] text-gold uppercase">
          <Swords className="h-4 w-4" />
          Pertempuran {targetTerritory.name}
        </div>

        <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="flex flex-col items-center text-center">
            {attacker && (
              <KingPortrait
                characterId={attacker.characterId}
                avatarDataUrl={attacker.avatarDataUrl}
                size={76}
              />
            )}
            <p className="font-display mt-2 text-lg font-bold text-parchment">
              {attacker?.name}
            </p>
            <p className="text-xs text-gold">Kekuatan {battle.atkStrength}</p>
          </div>

          <div className="font-display text-2xl font-bold text-ember">VS</div>

          <div className="flex flex-col items-center text-center">
            <KingPortrait
              characterId={defender ? defender.characterId : battle.toId}
              avatarDataUrl={defender?.avatarDataUrl}
              size={76}
            />
            <p className="font-display mt-2 text-lg font-bold text-parchment">
              {defender ? defender.name : `Penjaga ${targetTerritory.name}`}
            </p>
            <p className="text-xs text-parchment-dim">
              Bertahan {battle.defStrength}
            </p>
          </div>
        </div>

        {/* Strength clash bar */}
        <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-sea">
          <div
            className="h-full bg-gradient-to-r from-gold to-ember transition-all"
            style={{ width: `${atkPct}%` }}
          />
        </div>

        {/* Outcome banner */}
        <div
          className={`mt-4 flex items-center justify-center gap-2 rounded-sm py-2.5 text-sm font-bold ${
            battle.captured
              ? "bg-gold/20 text-gold-bright"
              : "bg-ember/20 text-ember"
          }`}
        >
          {battle.captured ? (
            <>
              <Trophy className="h-4 w-4" /> {targetTerritory.name} Berhasil Ditaklukkan!
            </>
          ) : (
            <>
              <ShieldAlert className="h-4 w-4" /> Serangan Dipukul Mundur!
            </>
          )}
        </div>

        {/* Tactical highlights */}
        {battle.highlights.length > 0 && (
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {battle.highlights.map((h, i) => (
              <span
                key={i}
                className="rounded-sm border border-gold/30 bg-ink px-2 py-0.5 text-[11px] text-parchment-dim"
              >
                {h}
              </span>
            ))}
          </div>
        )}

        {atkChar && (
          <p className="mt-4 text-center text-xs italic text-parchment-dim">
            "{battle.captured ? atkChar.quote : defChar.quote}"
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-sm bg-gold py-2.5 text-sm font-bold text-ink hover:bg-gold-bright"
        >
          Lanjutkan
        </button>
      </div>
    </div>
  );
}
