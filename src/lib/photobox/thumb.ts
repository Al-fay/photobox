import { applyFilter, type FilterId } from "./filters";

const THUMB_WIDTH = 240;

export async function makeThumb(
  blob: Blob,
  aspect: number,
  filter: FilterId,
): Promise<string> {
  if (filter === "none") return URL.createObjectURL(blob);
  const bmp = await createImageBitmap(blob);
  try {
    const w = THUMB_WIDTH;
    const h = Math.round(w / aspect);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas tidak tersedia");
    ctx.drawImage(bmp, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h);
    applyFilter(data, filter);
    ctx.putImageData(data, 0, 0);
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
