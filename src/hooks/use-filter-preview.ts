"use client";

import { useEffect, type RefObject } from "react";
import { cropRect } from "@/lib/photobox/crop";
import { applyFilter, type FilterId } from "@/lib/photobox/filters";

const PREVIEW_WIDTH = 480;
const FRAME_MS = 40;

interface Options {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  filter: FilterId;
  aspect: number;
  enabled: boolean;
}

export function useFilterPreview({
  videoRef,
  canvasRef,
  filter,
  aspect,
  enabled,
}: Options) {
  useEffect(() => {
    const v = videoRef.current;
    const c = canvasRef.current;
    if (!enabled || filter === "none" || !v || !c) return;

    const w = PREVIEW_WIDTH;
    const h = Math.round(w / aspect);
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last < FRAME_MS || !v.videoWidth) return;
      last = t;
      const { sx, sy, sw, sh } = cropRect(v.videoWidth, v.videoHeight, aspect);
      ctx.drawImage(v, sx, sy, sw, sh, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      applyFilter(data, filter);
      ctx.putImageData(data, 0, 0);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [videoRef, canvasRef, filter, aspect, enabled]);
}
