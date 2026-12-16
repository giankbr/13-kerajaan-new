import { ALL_UNITS, CHARACTERS, UNIT_LABEL, type Army, type GameEvent, type GameState } from "@13k/engine";
import { ShieldAlert, Swords, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { KingPortrait } from "./KingPortrait";

type BattleEvent = Extract<GameEvent, { type: "battle" }>;

interface Props {
  battle: BattleEvent;
  state: GameState;
  onClose: () => void;
}

function lossLine(army: Army): string {
  const parts = ALL_UNITS.filter((u) => army[u] > 0).map((u) => `${army[u]} ${UNIT_LABEL[u]}`);
  return parts.length ? parts.join(", ") : "Tanpa korban";
}

export function BattleModal({ battle, state, onClose }: Props) {
  const attacker = state.players.find((p) => p.id === battle.playerId);
  const defender = battle.defenderId ? state.players.find((p) => p.id === battle.defenderId) : null;
  const target = state.territories[battle.toId];
  const atkChar = attacker ? CHARACTERS[attacker.characterId] : null;
  const defChar = defender ? CHARACTERS[defender.characterId] : CHARACTERS[battle.toId];

  // Seen from the human's side: did *we* win?
  const humanIsDefender = Boolean(defender && !defender.isAi && attacker?.isAi);
  const good = humanIsDefender ? !battle.captured : battle.captured;
  const headline = humanIsDefender
    ? battle.captured
      ? `${target.name} jatuh!`
      : `${target.name} bertahan!`
    : battle.captured
      ? `${target.name} ditaklukkan!`
      : "Serbuan dipukul mundur";

  const total = Math.max(1, battle.atkStrength + battle.defStrength);
  const atkPct = Math.round((battle.atkStrength / total) * 100);
  const [fill, setFill] = useState(50);
  useEffect(() => {
    const id = requestAnimationFrame(() => setFill(atkPct));
    return () => cancelAnimationFrame(id);
  }, [atkPct]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Enter" || e.code === "Space" || e.code === "KeyE" || e.code === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b14]/80 px-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="battle-title" className="panel anim-banner w-full max-w-lg overflow-hidden rounded-2xl">
        <div className={`px-6 pt-6 pb-4 text-center ${good ? "bg-gold/10" : "bg-red-500/10"}`}>
          <p className="eyebrow flex items-center justify-center gap-1.5 text-parchment-dim">
            <Swords className="h-3.5 w-3.5" /> Pertempuran {target.name}
          </p>
          <h2 id="battle-title" aria-live="assertive" className={`font-display mt-2 flex items-center justify-center gap-2 text-4xl font-black ${good ? "text-gold-bright" : "text-red-300"}`}>
            {good ? <Trophy className="h-7 w-7" /> : <ShieldAlert className="h-7 w-7" />}
            {headline}
          </h2>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            <div className="flex flex-col items-center text-center">
              {attacker && <KingPortrait characterId={attacker.characterId} avatarDataUrl={attacker.avatarDataUrl} size={72} custom={!attacker.isAi} />}
              <p className="font-display mt-2 text-lg leading-tight font-bold">{attacker?.name}</p>
              <p className="tabular text-sm text-gold-bright">⚔ {battle.atkStrength}</p>
            </div>
            <span className="font-display text-xl font-black text-parchment-dim">VS</span>
            <div className="flex flex-col items-center text-center">
              <KingPortrait characterId={defender ? defender.characterId : battle.toId} avatarDataUrl={defender?.avatarDataUrl} size={72} custom={Boolean(defender && !defender.isAi)} />
              <p className="font-display mt-2 text-lg leading-tight font-bold">{defender ? defender.name : `Laskar ${target.name}`}</p>
              <p className="tabular text-sm text-red-300">🛡 {battle.defStrength}</p>
            </div>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-red-500/50">
            <div className="h-full rounded-full bg-gradient-to-r from-gold to-gold-bright transition-[width] duration-700 ease-out" style={{ width: `${fill}%` }} />
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/[0.04] p-3">
              <dt className="eyebrow text-parchment-dim">Gugur · penyerang</dt>
              <dd className="mt-1 text-parchment">{lossLine(battle.atkLoss)}</dd>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <dt className="eyebrow text-parchment-dim">Gugur · bertahan</dt>
              <dd className="mt-1 text-parchment">{lossLine(battle.defLoss)}</dd>
            </div>
          </dl>

          {battle.highlights.length > 0 && (
            <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
              {battle.highlights.map((h, i) => (
                <li key={i} className="rounded-full border border-gold/30 px-2.5 py-0.5 text-xs text-parchment-dim">
                  {h}
                </li>
              ))}
            </ul>
          )}

          {atkChar && (
            <p className="font-display mt-4 text-center text-base text-parchment-dim italic">
              “{battle.captured ? atkChar.quote : defChar.quote}”
            </p>
          )}

          <button type="button" onClick={onClose} autoFocus className="mt-5 w-full rounded-xl bg-gold py-3 font-bold text-ink hover:bg-gold-bright">
            Lanjutkan <kbd className="key ml-1">E</kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
