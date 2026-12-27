"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { cropOf, faceGeometry, type LandmarkXY } from "@/lib/beauty/face";
import { loadLandmarker, setLiveFace, setMode } from "@/lib/beauty/landmarker";
import {
  BEAUTY_OFF,
  beautyActive,
  type BeautyParams,
} from "@/lib/beauty/params";
import { liveEffects } from "@/lib/beauty/still";
import { cropRect } from "@/lib/photobox/crop";
import { applyFilter, type FilterId } from "@/lib/photobox/filters";

export type BeautyStatus =
  | "idle"
  | "loading"
  | "ready"
  | "noface"
  | "error"
  | "unsupported";

const PREVIEW_WIDTH = 480;
const FRAME_MS = 40; // sekitar 25 fps
const DETECT_MS = 66; // deteksi wajah sekitar 15 kali/detik
const NO_FACE_MS = 700;
const SMOOTHING = 0.55; // 1 = tanpa penghalusan gerak

interface Options {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  filter: FilterId;
  aspect: number;
  enabled: boolean;
  beauty: BeautyParams;
  onStatus?: (s: BeautyStatus) => void;
}

const ema = (prev: LandmarkXY[] | null, cur: LandmarkXY[]): LandmarkXY[] =>
  prev && prev.length === cur.length
    ? cur.map((p, i) => ({
        x: prev[i].x + (p.x - prev[i].x) * SMOOTHING,
        y: prev[i].y + (p.y - prev[i].y) * SMOOTHING,
      }))
    : cur.map((p) => ({ x: p.x, y: p.y }));

/**
 * Pratinjau langsung dengan filter warna dan percantik wajah.
 * Dengan WebGL2: satu render GPU (percantik + filter). Tanpa WebGL2: filter warna di CPU, percantik tidak tersedia.
 */
export function useFilterPreview({
  videoRef,
  canvasRef,
  filter,
  aspect,
  enabled,
  beauty,
  onStatus,
}: Options) {
  // Nilai yang berubah-ubah dibaca lewat ref agar menggeser slider tidak memulai ulang pelacakan wajah.
  const filterRef = useRef(filter);
  const beautyRef = useRef(beauty);
  useEffect(() => {
    filterRef.current = filter;
    beautyRef.current = beauty;
  });

  const wantBeauty = beautyActive(beauty);
  const needsProcessing = filter !== "none" || wantBeauty;

  useEffect(() => {
    const v = videoRef.current;
    const c = canvasRef.current;
    if (!enabled || !v || !c || !needsProcessing) {
      onStatus?.("idle");
      return;
    }

    const w = PREVIEW_WIDTH;
    const h = Math.round(w / aspect);
    c.width = w;
    c.height = h;
    const fx = liveEffects();
    const ctx = c.getContext(
      "2d",
      fx ? undefined : { willReadFrequently: true },
    );
    if (!ctx) return;

    let cancelled = false;
    let lm: FaceLandmarker | null = null;
    let status: BeautyStatus = "idle";
    const report = (s: BeautyStatus) => {
      if (s !== status) {
        status = s;
        onStatus?.(s);
      }
    };

    if (!wantBeauty) report("idle");
    else if (!fx) report("unsupported");
    else {
      report("loading");
      loadLandmarker()
        .then(async (l) => {
          await setMode(l, "VIDEO");
          if (cancelled) return;
          lm = l;
          report("ready");
        })
        .catch(() => !cancelled && report("error"));
    }

    let raf = 0;
    let last = 0;
    let lastDetect = 0;
    let lastTs = 0;
    let lastFaceAt = 0;
    let smooth: LandmarkXY[] | null = null;

    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last < FRAME_MS || !v.videoWidth) return;
      last = t;
      const vw = v.videoWidth;
      const vh = v.videoHeight;

      if (lm && t - lastDetect >= DETECT_MS) {
        lastDetect = t;
        const ts = Math.max(performance.now(), lastTs + 1); // stempel waktu harus terus naik
        lastTs = ts;
        try {
          const first = lm.detectForVideo(v, ts).faceLandmarks[0];
          if (first) {
            smooth = ema(smooth, first);
            lastFaceAt = t;
            setLiveFace({
              landmarks: smooth,
              w: vw,
              h: vh,
              t: performance.now(),
            });
            report("ready");
          } else if (t - lastFaceAt > NO_FACE_MS) {
            smooth = null;
            setLiveFace(null);
            report("noface");
          }
        } catch {
          // satu frame gagal dideteksi: lewati
        }
      }

      const color = filterRef.current;
      const params = beautyRef.current;
      if (fx) {
        const geom =
          lm && smooth
            ? faceGeometry(
                {
                  landmarks: smooth,
                  frame: { w: vw, h: vh, aspect, mirrored: false },
                },
                aspect,
              )
            : null;
        if (
          fx.render({
            source: v,
            crop: cropOf(vw, vh, aspect),
            outW: w,
            outH: h,
            face: geom,
            beauty: wantBeauty ? params : BEAUTY_OFF,
            color,
          })
        ) {
          ctx.drawImage(fx.canvas, 0, 0);
          return;
        }
      }
      // Cadangan CPU: hanya filter warna.
      const { sx, sy, sw, sh } = cropRect(vw, vh, aspect);
      ctx.drawImage(v, sx, sy, sw, sh, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      applyFilter(data, color);
      ctx.putImageData(data, 0, 0);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      setLiveFace(null);
    };
  }, [
    videoRef,
    canvasRef,
    aspect,
    enabled,
    needsProcessing,
    wantBeauty,
    onStatus,
  ]);
}
