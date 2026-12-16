import { useGameStore, type GuideStep } from "../store/gameStore";

const COPY: Record<Exclude<GuideStep, "done">, string> = {
  select: "1/4 · Klik pulau milikmu di peta 3D",
  recruit: "2/4 · Rekrut Infantri dari kartu Militer di bawah",
  attack: "3/4 · Klik pulau tetangga (netral/musuh) → Serang Sekarang",
  end: "4/4 · Selesai? Klik Akhiri Turn (atau pakai aksi ke-2 dulu)",
};

export function GuideBanner() {
  const guideStep = useGameStore((s) => s.guideStep);
  const skipGuide = useGameStore((s) => s.skipGuide);
  if (guideStep === "done") return null;

  return (
    <div className="anim-banner pointer-events-auto flex max-w-xl items-center gap-3 rounded-sm border-2 border-gold bg-ink/95 px-3 py-2 shadow-2xl">
      <p className="flex-1 text-xs font-semibold text-gold-bright">{COPY[guideStep]}</p>
      <button
        type="button"
        onClick={skipGuide}
        className="shrink-0 text-[11px] text-parchment-dim underline hover:text-parchment"
      >
        Lewati
      </button>
    </div>
  );
}
