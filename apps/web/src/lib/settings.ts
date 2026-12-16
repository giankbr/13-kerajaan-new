import { create } from "zustand";

export type Quality = "high" | "medium" | "low";

export interface QualityProfile {
  dpr: [number, number];
  shadows: boolean;
  shadowMap: number;
  postFx: boolean;
  /** Grass tufts & flowers */
  groundCover: boolean;
  /** Clouds, birds, dolphins, merchant boats */
  ambientLife: boolean;
}

export const QUALITY: Record<Quality, QualityProfile> = {
  high: { dpr: [1, 1.5], shadows: true, shadowMap: 2048, postFx: true, groundCover: true, ambientLife: true },
  medium: { dpr: [1, 1.25], shadows: true, shadowMap: 1024, postFx: false, groundCover: true, ambientLife: true },
  low: { dpr: [0.75, 1], shadows: false, shadowMap: 512, postFx: false, groundCover: false, ambientLife: false },
};

export const QUALITY_LABEL: Record<Quality, string> = { high: "Tinggi", medium: "Sedang", low: "Rendah" };

const KEY = "13k-quality";

function initial(): Quality {
  try {
    const saved = localStorage.getItem(KEY) as Quality | null;
    if (saved && saved in QUALITY) return saved;
  } catch {
    /* ignore */
  }
  // Phones and small GPUs start on medium
  const coarse = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
  return coarse ? "medium" : "high";
}

export const prefersReducedMotion =
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

interface SettingsStore {
  quality: Quality;
  setQuality: (q: Quality) => void;
}

export const useSettings = create<SettingsStore>((set) => ({
  quality: initial(),
  setQuality: (quality) => {
    try {
      localStorage.setItem(KEY, quality);
    } catch {
      /* ignore */
    }
    set({ quality });
  },
}));

export function useQuality(): QualityProfile {
  return QUALITY[useSettings((s) => s.quality)];
}
