export interface LoadedSticker {
  el: HTMLImageElement;
  ratio: number;
}

const cache = new Map<string, Promise<LoadedSticker>>();

export function loadSticker(src: string): Promise<LoadedSticker> {
  let p = cache.get(src);
  if (!p) {
    p = load(src);
    cache.set(src, p);
    p.catch(() => cache.delete(src));
  }
  return p;
}

async function load(src: string): Promise<LoadedSticker> {
  let url = src;
  if (/\.svg(\?|$)/i.test(src)) {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`Stiker tidak bisa dimuat: ${src}`);
    const doc = new DOMParser().parseFromString(
      await res.text(),
      "image/svg+xml",
    );
    const svg = doc.documentElement;
    const vb = svg
      .getAttribute("viewBox")
      ?.trim()
      .split(/[\s,]+/)
      .map(Number);
    let w = parseFloat(svg.getAttribute("width") ?? "");
    let h = parseFloat(svg.getAttribute("height") ?? "");
    if (vb?.length === 4 && vb[2] > 0 && vb[3] > 0) [w, h] = [vb[2], vb[3]];
    if (!(w > 0 && h > 0)) [w, h] = [512, 512];
    svg.setAttribute("width", String(w));
    svg.setAttribute("height", String(h));
    url = URL.createObjectURL(
      new Blob([new XMLSerializer().serializeToString(svg)], {
        type: "image/svg+xml",
      }),
    );
  }
  const el = new Image();
  el.src = url;
  await el.decode();
  return { el, ratio: el.naturalWidth / el.naturalHeight };
}
