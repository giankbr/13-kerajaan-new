import { useGameStore } from "../store/gameStore";

export function Victory() {
  const state = useGameStore((s) => s.state);
  const reset = useGameStore((s) => s.reset);
  const winner = state?.players.find((p) => p.id === state.winnerId);
  const target = state?.winTarget ?? 13;
  const mode = state?.sessionMode ?? "epic";

  return (
    <main className="bg-atmosphere flex min-h-full flex-col items-center justify-center px-6 py-16">
      <div className="anim-banner text-center">
        <p className="text-xs font-semibold tracking-[0.35em] text-gold uppercase">
          {mode === "quick" ? "Quick Victory" : "Kaisar baru"}
        </p>
        <h1 className="font-display mt-3 text-5xl font-bold text-parchment sm:text-6xl">
          {winner?.name ?? "Raja"}
        </h1>
        <p className="mt-4 text-parchment-dim">
          {mode === "quick"
            ? `Menguasai ${target} pulau — tahta sementara Nusantara jatuh ke tanganmu.`
            : "13 kerajaan bersatu di bawah satu mahkota."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-10 rounded-sm bg-gold px-8 py-3.5 text-sm font-bold text-ink hover:bg-gold-bright"
        >
          Main lagi
        </button>
      </div>
    </main>
  );
}
