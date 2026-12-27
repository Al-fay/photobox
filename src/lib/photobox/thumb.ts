import { faceGeometry } from "@/lib/beauty/face";
import { getCachedFace } from "@/lib/beauty/landmarker";
import {
  BEAUTY_OFF,
  beautyActive,
  type BeautyParams,
} from "@/lib/beauty/params";
import { stillEffects } from "@/lib/beauty/still";
import { applyFilter, type FilterId } from "./filters";

const THUMB_WIDTH = 240;

export async function makeThumb(
  blob: Blob,
  aspect: number,
  filter: FilterId,
  beauty: BeautyParams = BEAUTY_OFF,
): Promise<string> {
  const wantBeauty = beautyActive(beauty);
  if (filter === "none" && !wantBeauty) return URL.createObjectURL(blob);
  const bmp = await createImageBitmap(blob);
  try {
    const w = THUMB_WIDTH;
    const h = Math.round(w / aspect);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;

    let done = false;
    const fx = wantBeauty ? stillEffects() : null;
    if (fx) {
      const face = getCachedFace(blob);
      const geom = face ? faceGeometry(face, aspect) : null;
      // Render 2× lalu diperkecil agar tepinya halus (tekstur GPU tidak memakai mipmap).
      if (
        fx.render({
          source: bmp,
          outW: w * 2,
          outH: h * 2,
          face: geom,
          beauty,
          color: filter,
        })
      ) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(fx.canvas, 0, 0, w, h);
          done = true;
        }
      }
    }
    if (!done) {
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas tidak tersedia");
      ctx.drawImage(bmp, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      applyFilter(data, filter);
      ctx.putImageData(data, 0, 0);
    }

    const out = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) =>
          b ? resolve(b) : reject(new Error("Gagal membuat gambar mini")),
        "image/jpeg",
        0.85,
      ),
    );
    return URL.createObjectURL(out);
  } finally {
    bmp.close();
  }
}
