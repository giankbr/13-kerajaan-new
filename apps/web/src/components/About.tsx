import { useGameStore } from "../store/gameStore";

export function About() {
  const setScreen = useGameStore((s) => s.setScreen);

  return (
    <main className="bg-atmosphere flex min-h-full flex-col items-center justify-center px-6 py-16">
      <div className="anim-fade-up max-w-lg text-center">
        <h1 className="font-display text-5xl font-black text-parchment">Dwipantara</h1>
        <p className="mt-2 text-sm text-gold">Jawa Kuno: “kepulauan di antara samudra”</p>
        <p className="mt-6 text-left leading-relaxed text-parchment-dim">
          Dwipantara adalah petualangan strategi di kepulauan Nusantara. Kamu memerintah sebagai raja,
          menjelajahi pulau-pulau, mendengar rakyat, menemukan harta, dan menyatukan kerajaan lewat
          diplomasi atau perang.
        </p>
        <p className="mt-4 text-left text-sm leading-relaxed text-parchment-dim/80">
          Terinspirasi dari game strategi Indonesia klasik era 2000-an. Seluruh mekanik, seni, dan kode
          di sini karya baru dan bukan produk resmi dari game mana pun.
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
