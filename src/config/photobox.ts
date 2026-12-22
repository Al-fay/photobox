import type { TemplateLayout } from "@/types/template";

export const COUNTDOWN_SECONDS = 3;
/** Jeda antar-foto setelah jepretan. */
export const SHOT_GAP_MS = 1200;
export const FLASH_MS = 150;
/** Lebar maksimum foto hasil jepretan (px). Menjaga memori tetap ringan di ponsel. */
export const MAX_CAPTURE_WIDTH = 1280;
export const JPEG_QUALITY = 0.92;

/** Rasio lebar/tinggi tiap frame foto menurut layout template. */
export const FRAME_ASPECT: Record<TemplateLayout, number> = {
  strip: 4 / 3,
  grid: 1,
};
