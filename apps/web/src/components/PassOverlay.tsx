import { useGameStore } from "../store/gameStore";

export function PassOverlay() {
  const state = useGameStore((s) => s.state);
  const acknowledgePass = useGameStore((s) => s.acknowledgePass);
  if (!state) return null;
  const player = state.players.find((p) => p.id === state.activePlayerId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 px-6 backdrop-blur-sm">
      <div className="anim-banner max-w-sm text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-gold uppercase">
          Serahkan perangkat
        </p>
        <h2 className="font-display mt-3 text-4xl font-bold text-parchment">
          {player?.name ?? "Raja"}
        </h2>
        <p className="mt-3 text-parchment-dim">Giliranmu. Siap?</p>
        <button
          type="button"
          onClick={acknowledgePass}
          className="mt-8 w-full rounded-sm bg-gold py-3.5 text-sm font-bold text-ink hover:bg-gold-bright"
        >
          Saya siap
        </button>
      </div>
    </div>
  );
}
