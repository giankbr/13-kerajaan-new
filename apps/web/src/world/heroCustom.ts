import type { TerritoryId } from "@13k/engine";
import { create } from "zustand";
import {
  EYE_COLORS,
  HAIR_COLORS,
  kingLook,
  SKIN_TONES,
  type BrowStyle,
  type Build,
  type EyeStyle,
  type FacialHair,
  type HairStyle,
  type HeroLook,
  type MouthStyle,
} from "./HeroModel";

/** The player's own tweaks on top of a kingdom's default king */
export interface HeroCustom {
  name?: string;
  gender?: "m" | "f";
  skin?: string;
  hair?: string;
  eyes?: EyeStyle;
  facialHair?: FacialHair;
  hairStyle?: HairStyle;
  build?: Build;
  brows?: BrowStyle;
  mouth?: MouthStyle;
  eyeColor?: string;
  blush?: boolean;
  /** Borrow another kingdom's face as the starting point */
  faceFrom?: TerritoryId;
  /** Wear another kingdom's royal dress (colours, kain, cape) */
  outfitFrom?: TerritoryId;
  /** Headwear, independent of the dress */
  headwear?: HeroLook["headwear"];
}

const KEY = "13k-hero-custom";

function load(): HeroCustom {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as HeroCustom;
  } catch {
    /* ignore */
  }
  return {};
}

interface CustomStore {
  custom: HeroCustom;
  patch: (p: Partial<HeroCustom>) => void;
  reset: () => void;
  randomize: () => void;
}

function save(custom: HeroCustom) {
  try {
    localStorage.setItem(KEY, JSON.stringify(custom));
  } catch {
    /* ignore */
  }
}

const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

export const useHeroCustom = create<CustomStore>((set, get) => ({
  custom: load(),
  patch: (p) => {
    const custom = { ...get().custom, ...p };
    save(custom);
    set({ custom });
  },
  reset: () => {
    const custom = { name: get().custom.name };
    save(custom);
    set({ custom });
  },
  randomize: () => {
    const gender = pick(["m", "m", "f"] as const);
    const custom: HeroCustom = {
      name: get().custom.name,
      gender,
      skin: pick(SKIN_TONES),
      hair: pick(HAIR_COLORS),
      eyes: pick(["bulat", "tajam", "sayu"] as const),
      facialHair: gender === "f" ? "none" : pick(["none", "kumis", "janggut", "brewok"] as const),
      hairStyle: gender === "f" ? pick(["gelung", "panjang"] as const) : pick(["pendek", "gelung", "plontos"] as const),
      build: pick(["ramping", "gagah"] as const),
      brows: pick(["lengkung", "tegas", "tipis"] as const),
      mouth: pick(["senyum", "kalem", "lebar"] as const),
      eyeColor: pick(EYE_COLORS),
      blush: Math.random() > 0.3,
      outfitFrom: get().custom.outfitFrom,
      headwear: get().custom.headwear,
    };
    save(custom);
    set({ custom });
  },
}));

const FACE_KEYS = ["skin", "hair", "eyes", "facialHair", "hairStyle", "build", "gender", "brows", "mouth", "eyeColor", "blush"] as const;
const DRESS_KEYS = ["outfit", "sarong", "sarongBand", "cape", "accent", "pants", "headwear"] as const;

/**
 * A kingdom's king with the player's customisation applied.
 * Face and dress can each be borrowed from a different kingdom; explicit tweaks win over both.
 */
export function heroLook(id: TerritoryId, custom: HeroCustom): HeroLook {
  const look: HeroLook = { ...kingLook(id) };
  const copy = (from: HeroLook, keys: readonly (keyof HeroLook)[]) => {
    for (const k of keys) (look as unknown as Record<string, unknown>)[k] = from[k];
  };
  if (custom.faceFrom && custom.faceFrom !== id) copy(kingLook(custom.faceFrom), FACE_KEYS);
  if (custom.outfitFrom && custom.outfitFrom !== id) copy(kingLook(custom.outfitFrom), DRESS_KEYS);

  const { name: _name, faceFrom: _f, outfitFrom: _o, ...tweaks } = custom;
  const baseGender = look.gender;
  for (const [k, v] of Object.entries(tweaks)) {
    if (v !== undefined) (look as unknown as Record<string, unknown>)[k] = v;
  }
  // switching Raja/Ratu shouldn't leave the other's hair or moustache behind
  if (custom.gender === "f" && custom.facialHair === undefined) look.facialHair = "none";
  if (custom.gender === "f" && custom.hairStyle === undefined) look.hairStyle = "gelung";
  if (custom.gender === "m" && baseGender === "f" && custom.hairStyle === undefined) look.hairStyle = "pendek";
  return look;
}

/** Stable cache key for portraits of a customised look */
export function customKey(custom: HeroCustom): string {
  const { name: _name, ...visual } = custom;
  return Object.entries(visual)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join(",");
}
