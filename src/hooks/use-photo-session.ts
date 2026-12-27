"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COUNTDOWN_SECONDS, FLASH_MS, SHOT_GAP_MS } from "@/config/photobox";
import { sleep } from "@/lib/sleep";
import { recentLiveFace, rememberFace } from "@/lib/beauty/landmarker";
import type { BeautyParams } from "@/lib/beauty/params";
import { makeThumb } from "@/lib/photobox/thumb";
import type { FilterId } from "@/lib/photobox/filters";
export interface Shot {
  url: string; // object URL sementara (hanya di browser)
  blob: Blob;
}

type Phase = "idle" | "running" | "done";

interface Options {
  frames: number;
  aspect: number;
  capture: (aspect: number) => Promise<Blob>;
  filter: FilterId;
  beauty: BeautyParams;
  mirrored: boolean;
  onComplete?: () => void;
}

export function usePhotoSession({
  frames,
  aspect,
  capture,
  filter,
  beauty,
  mirrored,
  onComplete,
}: Options) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [shots, setShots] = useState<Shot[]>([]);
  const [current, setCurrent] = useState(0);
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const urlsRef = useRef<string[]>([]);

  const clear = useCallback(() => {
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    urlsRef.current = [];
    setShots([]);
    setCurrent(0);
  }, []);

  const start = useCallback(async () => {
    if (abortRef.current) return; // cegah klik ganda / sesi dobel
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    clear();
    setError(null);
    setPhase("running");

    try {
      for (let i = 0; i < frames; i++) {
        setCurrent(i + 1);
        for (let s = COUNTDOWN_SECONDS; s > 0; s--) {
          setCount(s);
          await sleep(1000, ctrl.signal);
        }
        setCount(null);

        const blob = await capture(aspect);
        if (ctrl.signal.aborted)
          throw new DOMException("Aborted", "AbortError");
        const live = recentLiveFace();
        if (live)
          rememberFace(blob, {
            landmarks: live.landmarks,
            frame: { w: live.w, h: live.h, aspect, mirrored },
          });
        const url = await makeThumb(blob, aspect, filter, beauty);
        if (ctrl.signal.aborted) {
          URL.revokeObjectURL(url);
          throw new DOMException("Aborted", "AbortError");
        }
        urlsRef.current.push(url);
        setShots((prev) => [...prev, { url, blob }]);

        setFlash(true);
        await sleep(FLASH_MS, ctrl.signal);
        setFlash(false);
        if (i < frames - 1) await sleep(SHOT_GAP_MS, ctrl.signal);
      }
      setPhase("done");
      onComplete?.();
    } catch (err) {
      clear();
      setPhase("idle");
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        setError("Foto gagal diambil. Coba mulai lagi.");
      }
    } finally {
      setCount(null);
      setFlash(false);
      abortRef.current = null;
    }
  }, [frames, aspect, capture, filter, beauty, mirrored, onComplete, clear]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  const reset = useCallback(() => {
    clear();
    setPhase("idle");
    setError(null);
  }, [clear]);

  // Komponen dilepas: batalkan sesi dan bersihkan object URL.
  useEffect(
    () => () => {
      abortRef.current?.abort();
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current = [];
    },
    [],
  );

  return { phase, shots, current, count, flash, error, start, cancel, reset };
}
