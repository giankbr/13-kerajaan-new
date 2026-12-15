import { CHARACTER_LIST, CHARACTERS, type TerritoryId } from "@13k/engine";
import { Upload } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import { KingPortrait } from "./KingPortrait";

export function HotseatSetup() {
  const seats = useGameStore((s) => s.seats);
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
              Pilih Raja & Kerajaan
            </h1>
            <p className="mt-1 text-sm text-parchment-dim">
              Hot-seat 2–13 pemain. Bisa upload foto wajah sendiri kayak versi klasik!
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold tracking-wider text-gold uppercase">
              Pemain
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

        <ul className="mt-6 max-h-[54vh] space-y-3 overflow-y-auto pr-1">
          {seats.map((seat, i) => {
            const profile = CHARACTERS[seat.characterId];
            return (
              <li
                key={i}
                className="flex flex-col gap-3 rounded-sm border border-sea-mid/50 bg-ink-soft/90 p-3 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <KingPortrait
                    characterId={seat.characterId}
                    avatarDataUrl={seat.avatarDataUrl}
                    size={58}
                  />
                  <label className="flex cursor-pointer items-center gap-1 rounded-sm border border-gold/30 px-2 py-1 text-[11px] text-parchment-dim hover:border-gold hover:text-parchment">
                    <Upload className="h-3 w-3" />
                    Foto
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => onUpload(i, e.target.files?.[0])}
                    />
                  </label>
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
          Mulai Perang Nusantara
        </button>
      </div>
    </main>
  );
}
