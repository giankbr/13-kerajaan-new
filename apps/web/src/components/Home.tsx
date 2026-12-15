import { useGameStore } from "../store/gameStore";

export function Home() {
  const setScreen = useGameStore((s) => s.setScreen);

  return (
    <main className="bg-atmosphere relative flex min-h-full flex-col items-center justify-center overflow-hidden px-6 py-16">
      <div className="map-texture pointer-events-none absolute inset-0 opacity-60" />
      <div className="anim-fade-up relative z-10 flex max-w-xl flex-col items-center text-center">
        <p className="mb-3 text-xs font-semibold tracking-[0.35em] text-gold uppercase">
          Strategi bergiliran
        </p>
        <h1 className="font-display text-6xl leading-none font-bold text-parchment sm:text-7xl md:text-8xl">
          13 Kerajaan
        </h1>
        <p className="mt-5 max-w-md text-base text-parchment-dim sm:text-lg">
          Satukan archipelago. Jadi Kaisar. Main bareng di satu perangkat atau
          room online.
        </p>
        <div className="mt-10 flex w-full max-w-sm flex-col gap-3">
          <button
            type="button"
            onClick={() => setScreen("setup-hotseat")}
            className="rounded-sm bg-gold px-6 py-3.5 text-sm font-bold tracking-wide text-ink transition hover:bg-gold-bright"
          >
            Hot-seat
          </button>
          <button
            type="button"
            onClick={() => setScreen("setup-online")}
            className="rounded-sm border border-gold/40 bg-ink-soft/80 px-6 py-3.5 text-sm font-bold tracking-wide text-parchment transition hover:border-gold"
          >
            Online room
          </button>
          <button
            type="button"
            onClick={() => setScreen("about")}
            className="mt-2 text-sm text-parchment-dim underline-offset-4 hover:text-parchment hover:underline"
          >
            Tentang
          </button>
        </div>
      </div>
    </main>
  );
}
