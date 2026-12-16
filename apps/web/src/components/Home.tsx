import { loadSavedGame, savedMode, useGameStore } from "../store/gameStore";

export function Home() {
  const setScreen = useGameStore((s) => s.setScreen);
  const resumeSaved = useGameStore((s) => s.resumeSaved);
  const saved = loadSavedGame();
  const adventure = savedMode() === "adventure";

  return (
    <main className="bg-atmosphere relative flex min-h-full flex-col items-center justify-center overflow-hidden px-6 py-16">
      <div className="map-texture pointer-events-none absolute inset-0 opacity-60" />
      <div className="anim-fade-up relative z-10 flex max-w-2xl flex-col items-center text-center">
        <p className="eyebrow text-gold">Petualangan Nusantara</p>
        <h1 className="font-display mt-3 text-7xl leading-[0.9] font-black text-parchment sm:text-8xl md:text-9xl">
          13 Kerajaan
        </h1>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-parchment-dim">
          Jadilah raja, jelajahi pulau-pulau Nusantara, dengarkan rakyatmu, temukan harta karun, dan satukan
          kerajaan-kerajaan di bawah panjimu.
        </p>
        <div className="mt-10 flex w-full max-w-sm flex-col gap-3">
          {saved && (
            <button
              type="button"
              onClick={resumeSaved}
              className="rounded-2xl border border-emerald-300/50 bg-emerald-600/90 px-6 py-4 text-base font-bold text-white transition hover:bg-emerald-500"
            >
              Lanjutkan {adventure ? "Petualangan" : "Game"} · Hari {saved.turn}
            </button>
          )}
          <button
            type="button"
            onClick={() => setScreen("king-select")}
            className="rounded-2xl bg-gold px-6 py-4 text-base font-extrabold text-ink shadow-[0_10px_30px_rgba(201,162,39,0.3)] transition hover:bg-gold-bright"
          >
            Mulai Petualangan Baru
          </button>
          <button
            type="button"
            onClick={() => setScreen("setup-hotseat")}
            className="rounded-2xl border border-white/15 px-6 py-3.5 text-sm font-semibold text-parchment transition hover:border-gold/60"
          >
            Mode Klasik · peta strategi
          </button>
          <button
            type="button"
            onClick={() => setScreen("about")}
            className="mt-1 text-sm text-parchment-dim underline-offset-4 hover:text-parchment hover:underline"
          >
            Tentang
          </button>
        </div>
      </div>
    </main>
  );
}
