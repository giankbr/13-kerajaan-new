import { useGameStore } from "../store/gameStore";

export function About() {
  const setScreen = useGameStore((s) => s.setScreen);

  return (
    <main className="bg-atmosphere flex min-h-full flex-col items-center justify-center px-6 py-16">
      <div className="anim-fade-up max-w-lg text-center">
        <h1 className="font-display text-4xl font-bold text-parchment">Tentang</h1>
        <p className="mt-6 text-left text-parchment-dim leading-relaxed">
          <span className="text-parchment">13 Kerajaan</span> rebuild modern
          terinspirasi game strategi klasik karya{" "}
          <span className="text-gold">David Setiabudi</span> / Divine Kids.
          Mekanik, seni, dan kode di sini karya baru — hybrid core loop
          (rekrut, latih, bangun, serang) dengan hot-seat + online room.
        </p>
        <p className="mt-4 text-left text-sm text-parchment-dim/80 leading-relaxed">
          Bukan port resmi. Hormati karya asli; main versi modern ini buat
          nostalgia bareng teman.
        </p>
        <button
          type="button"
          onClick={() => setScreen("home")}
          className="mt-10 rounded-sm border border-gold/40 px-6 py-3 text-sm font-bold text-parchment hover:border-gold"
        >
          Kembali
        </button>
      </div>
    </main>
  );
}
