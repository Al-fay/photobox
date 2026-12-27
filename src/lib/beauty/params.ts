/** Kekuatan tiap efek, 0..1. */
export interface BeautyParams {
  /** haluskan kulit */
  smooth: number;
  /** cerahkan kulit */
  bright: number;
  /** perbesar mata */
  eyes: number;
  /** ramping wajah */
  slim: number;
  /** rona pipi (blush on) */
  blush: number;
  /** lip tint tipis */
  tint: number;
  /** soft dreamy glow (ala Paris IG) */
  glow: number;
}

export const BEAUTY_OFF: BeautyParams = {
  smooth: 0,
  bright: 0,
  eyes: 0,
  slim: 0,
  blush: 0,
  tint: 0,
  glow: 0,
};

export type BeautyPreset =
  | "off"
  | "natural"
  | "paris"
  | "peach"
  | "cantik"
  | "ekstra";

export const BEAUTY_PRESETS = [
  { id: "off", label: "Mati", base: BEAUTY_OFF },
  {
    id: "natural",
    label: "Natural",
    base: {
      smooth: 0.5,
      bright: 0.25,
      eyes: 0.08,
      slim: 0.05,
      blush: 0.18,
      tint: 0.15,
      glow: 0.12,
    },
  },
  {
    id: "paris",
    label: "Paris Glow",
    base: {
      smooth: 0.72,
      bright: 0.35,
      eyes: 0.12,
      slim: 0.08,
      blush: 0.25,
      tint: 0.2,
      glow: 0.55,
    },
  },
  {
    id: "peach",
    label: "Peach IG",
    base: {
      smooth: 0.68,
      bright: 0.3,
      eyes: 0.15,
      slim: 0.1,
      blush: 0.55,
      tint: 0.4,
      glow: 0.28,
    },
  },
  {
    id: "cantik",
    label: "Cantik",
    base: {
      smooth: 0.75,
      bright: 0.4,
      eyes: 0.18,
      slim: 0.12,
      blush: 0.32,
      tint: 0.28,
      glow: 0.22,
    },
  },
  {
    id: "ekstra",
    label: "Ekstra",
    base: {
      smooth: 1,
      bright: 0.55,
      eyes: 0.3,
      slim: 0.22,
      blush: 0.45,
      tint: 0.35,
      glow: 0.38,
    },
  },
] as const satisfies readonly {
  id: BeautyPreset;
  label: string;
  base: BeautyParams;
}[];

/** Pilihan pengguna: preset + pengali kekuatan (0..1). */
export interface BeautySetting {
  preset: BeautyPreset;
  strength: number;
}

export const DEFAULT_BEAUTY: BeautySetting = { preset: "off", strength: 1 };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function resolveBeauty(s: BeautySetting): BeautyParams {
  const base =
    BEAUTY_PRESETS.find((p) => p.id === s.preset)?.base ?? BEAUTY_OFF;
  const k = clamp01(s.strength);
  return {
    smooth: base.smooth * k,
    bright: base.bright * k,
    eyes: base.eyes * k,
    slim: base.slim * k,
    blush: base.blush * k,
    tint: base.tint * k,
    glow: base.glow * k,
  };
}

export const beautyActive = (p: BeautyParams) =>
  p.smooth > 0.01 ||
  p.bright > 0.01 ||
  p.eyes > 0.01 ||
  p.slim > 0.01 ||
  p.blush > 0.01 ||
  p.tint > 0.01 ||
  p.glow > 0.01;
