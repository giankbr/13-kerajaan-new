import { CHARACTER_LIST, CHARACTERS, type TerritoryId } from "@13k/engine";
import { Bot, Upload, User } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import { KingPortrait } from "./KingPortrait";

export function HotseatSetup() {
  const seats = useGameStore((s) => s.seats);
  const sessionMode = useGameStore((s) => s.sessionMode);
  const setSessionMode = useGameStore((s) => s.setSessionMode);
  const setSeats = useGameStore((s) => s.setSeats);
  const updateSeat = useGameStore((s) => s.updateSeat);
  const startHotseat = useGameStore((s) => s.startHotseat);
  const setScreen = useGameStore((s) => s.setScreen);

  function onUpload(i: number, file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateSeat(i, { avatarDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <main className="bg-atmosphere flex min-h-full flex-col items-center px-4 py-8">
      <div className="anim-fade-up w-full max-w-2xl">
        <button
          type="button"
          onClick={() => setScreen("home")}
          className="mb-4 text-sm text-parchment-dim hover:text-parchment"
        >
          ← Beranda
        </button>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-bold text-parchment">
              Pilih Mode & Raja
            </h1>
            <p className="mt-1 text-sm text-parchment-dim">
              Solo vs Bot AI atau hot-seat. Session pendek atau epik.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold tracking-wider text-gold uppercase">
              Raja
            </span>
            <button
              type="button"
              className="h-9 w-9 rounded-sm border border-gold/40 text-lg hover:border-gold"
              onClick={() => setSeats(seats.length - 1)}
            >
              −
            </button>
            <span className="font-display w-8 text-center text-2xl text-parchment">
              {seats.length}
            </span>
            <button
              type="button"
              className="h-9 w-9 rounded-sm border border-gold/40 text-lg hover:border-gold"
              onClick={() => setSeats(seats.length + 1)}
            >
              +
            </button>
          </div>
        </div>

        {/* Quick vs Epic — Polytopia-style session length */}
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSessionMode("quick")}
            className={`rounded-sm border-2 px-3 py-3 text-left transition ${
              sessionMode === "quick"
                ? "border-gold bg-gold/15"
                : "border-sea-mid/50 bg-ink-soft/80 hover:border-gold/40"
            }`}
          >
            <p className="text-xs font-bold tracking-wider text-gold uppercase">Quick</p>
            <p className="font-display mt-0.5 text-lg font-bold text-parchment">
              Menang di 7 pulau
            </p>
            <p className="mt-0.5 text-[11px] text-parchment-dim">
              ~15–25 menit · recommended
            </p>
          </button>
          <button
            type="button"
            onClick={() => setSessionMode("epic")}
            className={`rounded-sm border-2 px-3 py-3 text-left transition ${
              sessionMode === "epic"
                ? "border-gold bg-gold/15"
                : "border-sea-mid/50 bg-ink-soft/80 hover:border-gold/40"
            }`}
          >
            <p className="text-xs font-bold tracking-wider text-gold uppercase">Epic</p>
            <p className="font-display mt-0.5 text-lg font-bold text-parchment">
              Satukan seluruh 13 pulau
            </p>
            <p className="mt-0.5 text-[11px] text-parchment-dim">
              Full conquest · lebih lama
            </p>
          </button>
        </div>

        <ul className="mt-6 max-h-[46vh] space-y-3 overflow-y-auto pr-1">
          {seats.map((seat, i) => {
            const profile = CHARACTERS[seat.characterId];
            return (
              <li
                key={i}
                className="flex flex-col gap-3 rounded-sm border border-sea-mid/50 bg-ink-soft/90 p-3 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-2.5">
                  <KingPortrait
                    characterId={seat.characterId}
                    avatarDataUrl={seat.avatarDataUrl}
                    size={56}
                  />
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => updateSeat(i, { isAi: !seat.isAi })}
                      className={`flex items-center gap-1 rounded-sm border px-2 py-1 text-[11px] font-bold ${
                        seat.isAi
                          ? "border-purple-400/60 bg-purple-950/60 text-purple-200"
                          : "border-gold/50 bg-gold/15 text-gold-bright"
                      } disabled:opacity-80`}
                    >
                      {seat.isAi ? (
                        <>
                          <Bot className="h-3 w-3" /> Bot AI
                        </>
                      ) : (
                        <>
                          <User className="h-3 w-3" /> Pemain
                        </>
                      )}
                    </button>
                    <label className="flex cursor-pointer items-center justify-center gap-1 rounded-sm border border-sea-mid/60 px-2 py-0.5 text-[10px] text-parchment-dim hover:border-gold hover:text-parchment">
                      <Upload className="h-2.5 w-2.5" />
                      Foto
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => onUpload(i, e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>

                <div className="grid flex-1 gap-2 sm:grid-cols-2">
                  <input
                    value={seat.name}
                    onChange={(e) => updateSeat(i, { name: e.target.value })}
                    className="rounded-sm border border-sea-mid/60 bg-ink px-3 py-2 text-sm text-parchment outline-none focus:border-gold"
                    placeholder={`Raja ${i + 1}`}
                  />
                  <select
                    value={seat.characterId}
                    onChange={(e) => {
                      const nextId = e.target.value as TerritoryId;
                      updateSeat(i, {
                        characterId: nextId,
                        name: CHARACTERS[nextId].kingName,
                      });
                    }}
                    className="rounded-sm border border-sea-mid/60 bg-ink px-3 py-2 text-sm text-parchment outline-none focus:border-gold"
                  >
                    {CHARACTER_LIST.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.region} — {c.kingName}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-parchment-dim sm:col-span-2">
                    <span className="font-semibold text-gold">{profile.traitName}:</span>{" "}
                    {profile.traitDesc}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          onClick={startHotseat}
          className="mt-6 w-full rounded-sm bg-gold py-3.5 text-sm font-bold tracking-wide text-ink hover:bg-gold-bright"
        >
          Mulai {sessionMode === "quick" ? "Quick" : "Epic"} · Menang di{" "}
          {sessionMode === "quick" ? "7" : "13"} pulau
        </button>
      </div>
    </main>
  );
}
