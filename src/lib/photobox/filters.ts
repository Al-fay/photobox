/** Penyesuaian warna per piksel. Urutan: saturasi → sepia → kontras → angkat hitam → tint → kecerahan. */
export interface Adjust {
  saturation?: number; // 1 = normal, 0 = hitam putih
  sepia?: number; // 0..1
  contrast?: number; // 1 = normal
  lift?: number; // 0..255, mengangkat warna hitam (kesan pudar)
  tint?: [number, number, number]; // pengali R,G,B
  brightness?: number; // tambahan -255..255
}

export const PHOTO_FILTERS = [
  { id: "none", label: "Asli" },
  { id: "bw", label: "Hitam putih", adjust: { saturation: 0, contrast: 1.12 } },
  { id: "sepia", label: "Sepia", adjust: { sepia: 0.9, contrast: 1.05 } },
  {
    id: "vintage",
    label: "Vintage",
    adjust: {
      saturation: 0.9,
      sepia: 0.35,
      contrast: 0.92,
      lift: 18,
      tint: [1.04, 1, 0.94],
    },
  },
  {
    id: "warm",
    label: "Hangat",
    adjust: { tint: [1.08, 1.02, 0.9], brightness: 4 },
  },
  { id: "cool", label: "Sejuk", adjust: { tint: [0.92, 1, 1.08] } },
  { id: "vivid", label: "Cerah", adjust: { saturation: 1.4, contrast: 1.1 } },
  {
    id: "soft",
    label: "Lembut",
    adjust: { saturation: 0.95, contrast: 0.88, lift: 10, brightness: 10 },
  },
] as const satisfies readonly { id: string; label: string; adjust?: Adjust }[];

export type FilterId = (typeof PHOTO_FILTERS)[number]["id"];

/** Penyesuaian lengkap (nilai bawaan terisi) untuk dikirim ke shader. */
export function adjustOf(id: FilterId): Required<Adjust> {
  const f = PHOTO_FILTERS.find((x) => x.id === id);
  const a: Adjust = f && "adjust" in f ? f.adjust : {};
  return {
    saturation: 1,
    sepia: 0,
    contrast: 1,
    lift: 0,
    tint: [1, 1, 1],
    brightness: 0,
    ...a,
  };
}

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Terapkan filter langsung ke data piksel. Murni JavaScript, jadi jalan di semua browser (tanpa ctx.filter). */
export function applyFilter(img: Pick<ImageData, "data">, id: FilterId) {
  const f = PHOTO_FILTERS.find((x) => x.id === id);
  const a: Adjust | undefined = f && "adjust" in f ? f.adjust : undefined;
  if (!a) return;
  const {
    saturation = 1,
    sepia = 0,
    contrast = 1,
    lift = 0,
    tint = [1, 1, 1],
    brightness = 0,
  } = a;
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i],
      g = d[i + 1],
      b = d[i + 2];
    if (saturation !== 1) {
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = l + (r - l) * saturation;
      g = l + (g - l) * saturation;
      b = l + (b - l) * saturation;
    }
    if (sepia) {
      const sr = 0.393 * r + 0.769 * g + 0.189 * b;
      const sg = 0.349 * r + 0.686 * g + 0.168 * b;
      const sb = 0.272 * r + 0.534 * g + 0.131 * b;
      r += (sr - r) * sepia;
      g += (sg - g) * sepia;
      b += (sb - b) * sepia;
    }
    if (contrast !== 1) {
      r = (r - 128) * contrast + 128;
      g = (g - 128) * contrast + 128;
      b = (b - 128) * contrast + 128;
    }
    if (lift) {
      const k = 1 - lift / 255;
      r = lift + r * k;
      g = lift + g * k;
      b = lift + b * k;
    }
    d[i] = clamp(r * tint[0] + brightness);
    d[i + 1] = clamp(g * tint[1] + brightness);
    d[i + 2] = clamp(b * tint[2] + brightness);
  }
}
