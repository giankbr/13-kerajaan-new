import { CHARACTERS, territoriesOwnedBy } from "@13k/engine";
import { useGameStore } from "../store/gameStore";
import { useWorldStore } from "../world/worldStore";
import { BrandMark } from "./BrandMark";
import { KingPortrait } from "./KingPortrait";

export function Victory() {
  const state = useGameStore((s) => s.state);
  const mode = useGameStore((s) => s.mode);
  const reset = useGameStore((s) => s.reset);
  const setScreen = useGameStore((s) => s.setScreen);
  const rpg = useWorldStore((w) => w.rpg);
  const winner = state?.players.find((p) => p.id === state.winnerId);
  const human = state?.players.find((p) => !p.isAi);
  const humanWon = winner && !winner.isAi;
  const defeated = Boolean(state && human && territoriesOwnedBy(state, human.id).length === 0);
  const char = winner ? CHARACTERS[winner.characterId] : null;
  const adventure = mode === "adventure";

  const stats = state
    ? [
        { k: "Hari", v: state.turn },
        { k: "Pulau", v: winner ? territoriesOwnedBy(state, winner.id).length : 0 },
        ...(adventure && humanWon
          ? [
              { k: "Level raja", v: rpg.level },
              { k: "Peti harta", v: rpg.chests.length },
            ]
          : []),
      ]
    : [];

  return (
    <main className="bg-atmosphere relative flex min-h-full flex-col items-center justify-center overflow-hidden px-6 py-16">
      <div className="map-texture pointer-events-none absolute inset-0 opacity-60" />
      <div className="anim-banner relative z-10 flex max-w-xl flex-col items-center text-center">
        <BrandMark className="h-12 w-12 text-gold" />
        <p className="eyebrow mt-4 text-gold">
          {humanWon ? (state?.sessionMode === "quick" ? "Kemenangan cepat" : "Nusantara bersatu") : defeated ? "Kerajaanmu runtuh" : "Tahta jatuh ke tangan lain"}
        </p>
        {(winner ?? human) && (
          <div className={`mt-6 ${defeated && !winner ? "grayscale" : ""}`}>
            <KingPortrait characterId={(winner ?? human)!.characterId} avatarDataUrl={(winner ?? human)!.avatarDataUrl} size={112} custom={adventure && !(winner ?? human)!.isAi} />
          </div>
        )}
        <h1 className="font-display mt-4 text-6xl leading-none font-black text-parchment sm:text-7xl">{(winner ?? human)?.name ?? "Raja"}</h1>
        <p className="mt-3 text-lg text-parchment-dim">
          {humanWon
            ? state?.sessionMode === "quick"
              ? `Menguasai ${state.winTarget} pulau — Dwipantara tunduk pada panjimu.`
              : "Seluruh Dwipantara bersatu di bawah satu panji."
            : winner
              ? `${human?.name ?? "Kamu"} harus mengakui ${winner.name} sebagai penguasa Dwipantara.`
              : "Pulau terakhirmu telah direbut. Bangkit lagi dan rebut kembali tahtamu."}
        </p>
        {char && <p className="font-display mt-3 text-lg text-parchment-dim italic">“{char.quote}”</p>}

        <dl className="mt-8 flex flex-wrap justify-center gap-3">
          {stats.map((s) => (
            <div key={s.k} className="panel min-w-24 rounded-xl px-4 py-3">
              <dt className="eyebrow text-parchment-dim">{s.k}</dt>
              <dd className="font-display tabular text-3xl font-black text-gold-bright">{s.v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-10 flex w-full max-w-sm flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              reset();
              setScreen(adventure ? "king-select" : "setup-hotseat");
            }}
            className="rounded-2xl bg-gold py-4 font-extrabold text-ink hover:bg-gold-bright"
          >
            Main lagi
          </button>
          <button type="button" onClick={reset} className="rounded-2xl border border-white/15 py-3 font-semibold hover:border-gold/60">
            Menu utama
          </button>
        </div>
      </div>
    </main>
  );
}
