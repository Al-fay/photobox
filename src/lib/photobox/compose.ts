import { FRAME_ASPECT } from "@/config/photobox";
import { siteConfig } from "@/config/site";
import type { PhotoTemplate } from "@/types/template";
import { applyFilter, type FilterId } from "./filters";
import { loadSticker } from "./sticker-loader";
import type { PlacedSticker } from "./sticker-state";

export type ComposeTemplate = Pick<
  PhotoTemplate,
  "frames" | "layout" | "bg" | "accent"
>;
export interface ComposeOptions {
  scale: 1 | 2;
  showDate: boolean;
  filter?: FilterId;
  stickers?: Pick<
    PlacedSticker,
    "src" | "x" | "y" | "size" | "ratio" | "rot" | "flip"
  >[];
  date?: Date;
}

const PAD = 32;
const GAP = 24;
const FOOTER = 120;
const RADIUS = 20;
const BORDER = 8;
const INK = "#2b1f3a";
const SANS = '"Nunito Variable", ui-sans-serif, system-ui, sans-serif';
const DISPLAY = '"Fredoka Variable", ui-rounded, system-ui, sans-serif';

export function layoutOf(t: Pick<ComposeTemplate, "frames" | "layout">) {
  const cols = t.layout === "grid" ? 2 : 1;
  const fw = cols === 2 ? 420 : 480;
  const fh = fw / FRAME_ASPECT[t.layout];
  const rows = Math.ceil(t.frames / cols);
  return {
    cols,
    fw,
    fh,
    width: PAD * 2 + cols * fw + (cols - 1) * GAP,
    height: PAD + rows * fh + (rows - 1) * GAP + FOOTER,
  };
}

/** Warna CSS yang tidak dikenali kanvas (browser lama) diganti fallback. */
function safeColor(
  ctx: CanvasRenderingContext2D,
  value: string,
  fallback: string,
) {
  ctx.fillStyle = "#123456";
  ctx.fillStyle = value;
  return ctx.fillStyle === "#123456" ? fallback : value;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function star(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? R * 0.45 : R;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function heart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.9);
  ctx.bezierCurveTo(
    cx - s * 1.6,
    cy - s * 0.1,
    cx - s * 0.8,
    cy - s * 1.3,
    cx,
    cy - s * 0.45,
  );
  ctx.bezierCurveTo(
    cx + s * 0.8,
    cy - s * 1.3,
    cx + s * 1.6,
    cy - s * 0.1,
    cx,
    cy + s * 0.9,
  );
  ctx.fill();
}

export async function composeStrip(
  photos: Blob[],
  template: ComposeTemplate,
  opts: ComposeOptions,
): Promise<Blob> {
  const {
    scale,
    showDate,
    filter = "none",
    stickers = [],
    date = new Date(),
  } = opts;
  const L = layoutOf(template);

  const canvas = document.createElement("canvas");
  canvas.width = L.width * scale;
  canvas.height = L.height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia");
  ctx.scale(scale, scale);

  const bg = safeColor(ctx, template.bg, "#ffd6ea");
  const accent = safeColor(ctx, template.accent, "#e0408f");

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, L.width, L.height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = BORDER;
  ctx.strokeRect(BORDER / 2, BORDER / 2, L.width - BORDER, L.height - BORDER);

  const bitmaps = await Promise.all(photos.map((b) => createImageBitmap(b)));
  try {
    bitmaps.forEach((bmp, i) => {
      const x = PAD + (i % L.cols) * (L.fw + GAP);
      const y = PAD + Math.floor(i / L.cols) * (L.fh + GAP);
      ctx.save();
      roundRect(ctx, x, y, L.fw, L.fh, RADIUS);
      ctx.clip();
      if (filter === "none") {
        ctx.drawImage(bmp, x, y, L.fw, L.fh);
      } else {
        const pw = Math.round(L.fw * scale);
        const ph = Math.round(L.fh * scale);
        const tmp = document.createElement("canvas");
        tmp.width = pw;
        tmp.height = ph;
        const tctx = tmp.getContext("2d", { willReadFrequently: true });
        if (!tctx) throw new Error("Canvas tidak tersedia");
        tctx.drawImage(bmp, 0, 0, pw, ph);
        const data = tctx.getImageData(0, 0, pw, ph);
        applyFilter(data, filter);
        tctx.putImageData(data, 0, 0);
        ctx.drawImage(tmp, x, y, L.fw, L.fh);
      }
      ctx.restore();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4;
      roundRect(ctx, x, y, L.fw, L.fh, RADIUS);
      ctx.stroke();
    });
  } finally {
    bitmaps.forEach((b) => b.close());
  }

  // Footer: dekorasi + nama + tanggal opsional.
  await document.fonts?.load(`700 36px ${DISPLAY}`).catch(() => undefined);
  const top = L.height - FOOTER;
  const midY = top + (FOOTER - PAD) / 2 + 4;
  ctx.fillStyle = accent;
  heart(ctx, PAD + 24, midY, 14);
  star(ctx, L.width - PAD - 24, midY, 18);

  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 38px ${DISPLAY}`;
  ctx.fillText(siteConfig.name, L.width / 2, showDate ? midY - 14 : midY);
  if (showDate) {
    ctx.font = `600 22px ${SANS}`;
    ctx.fillText(
      new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(date),
      L.width / 2,
      midY + 22,
    );
  }

  ctx.imageSmoothingQuality = "high";
  for (const s of stickers) {
    const { el } = await loadSticker(s.src);
    const w = s.size;
    const h = s.size / s.ratio;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    if (s.flip) ctx.scale(-1, 1);
    ctx.drawImage(el, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Gagal membuat gambar"))),
      "image/png",
    ),
  );
}
