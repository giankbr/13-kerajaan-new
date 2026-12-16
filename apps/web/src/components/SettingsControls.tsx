import { Volume2, VolumeX } from "lucide-react";
import { useState } from "react";
import { QUALITY_LABEL, useSettings, type Quality } from "../lib/settings";
import { sfx } from "../lib/sfx";

/** Sound + graphics controls, shared by the title screen and the pause menu */
export function SettingsControls({ onQualityChange }: { onQualityChange?: (q: Quality) => void }) {
  const [muted, setMuted] = useState(sfx.muted);
  const quality = useSettings((s) => s.quality);
  const setQuality = useSettings((s) => s.setQuality);

  return (
    <div className="flex flex-col gap-2.5">
      <button
        type="button"
        aria-pressed={!muted}
        onClick={() => {
          sfx.setMuted(!muted);
          setMuted(!muted);
        }}
        className="flex items-center justify-between rounded-xl border border-white/15 px-4 py-3 font-semibold hover:border-gold/60"
      >
        <span className="flex items-center gap-2">
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />} Suara
        </span>
        <span className={`text-sm ${muted ? "text-parchment-dim" : "text-gold-bright"}`}>{muted ? "Mati" : "Nyala"}</span>
      </button>
      <div className="rounded-xl border border-white/15 p-1.5" role="radiogroup" aria-label="Kualitas grafis">
        <p className="eyebrow px-2.5 pt-1 pb-1.5 text-left text-parchment-dim">Grafis</p>
        <div className="grid grid-cols-3 gap-1">
          {(["low", "medium", "high"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={quality === k}
              onClick={() => {
                if (k === quality) return;
                setQuality(k);
                onQualityChange?.(k);
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition ${quality === k ? "bg-gold text-ink" : "text-parchment-dim hover:bg-white/10"}`}
            >
              {QUALITY_LABEL[k]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
