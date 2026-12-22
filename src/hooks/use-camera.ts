"use client";

import { JPEG_QUALITY, MAX_CAPTURE_WIDTH } from "@/config/photobox";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

export type Facing = "user" | "environment";
export type CameraStatus = "idle" | "requesting" | "ready" | "error";
export type CameraErrorCode =
  | "insecure"
  | "unsupported"
  | "denied"
  | "not-found"
  | "in-use"
  | "ended"
  | "unknown";

type Support = "ok" | "insecure" | "unsupported";
type OpenResult = "ok" | "error" | "cancelled";

function getSupport(): Support {
  if (typeof window == "undefined") return "ok";
  if (!window.isSecureContext) return "insecure";
  if (!navigator.mediaDevices?.getUserMedia) return "unsupported";
  return "ok";
}

const subscribe = () => () => {};

export function useCameraSupport(): Support {
  return useSyncExternalStore(subscribe, getSupport, () => "ok" as const);
}

function mapError(err: unknown): CameraErrorCode {
  const name = err instanceof DOMException ? err.name : "";
  if (
    ["NotAllowedError", "SecurityError", "PermissionDeniedError"].includes(name)
  )
    return "denied";
  if (
    ["NotFoundError", "OverconstrainedError", "DevicesNotFoundError"].includes(
      name,
    )
  )
    return "not-found";
  if (["NotReadableError", "AbortError", "TrackStartError"].includes(name))
    return "in-use";
  return "unknown";
}

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestId = useRef(0);
  const facingRef = useRef<Facing>("user");

  const [status, setStatus] = useState<CameraStatus>("idle");
  const [error, setError] = useState<CameraErrorCode | null>(null);
  const [facing, setFacing] = useState<Facing>("user");
  const [canSwitch, setCanSwitch] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const release = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    const v = videoRef.current;
    if (v) v.srcObject = null;
  }, []);

  const open = useCallback(
    async (want: Facing): Promise<OpenResult> => {
      const support = getSupport();
      if (support !== "ok") {
        setError(support);
        setStatus("error");
        return "error";
      }

      const id = ++requestId.current;
      release();
      setVideoReady(false);
      setNotice(null);
      setError(null);
      setStatus("requesting");

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: want },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });
        if (id !== requestId.current) {
          stream.getTracks().forEach((t) => t.stop());
          return "cancelled";
        }

        streamRef.current = stream;
        facingRef.current = want;
        stream.getVideoTracks()[0]?.addEventListener("ended", () => {
          if (streamRef.current !== stream) return;
          release();
          setVideoReady(false);
          setError("ended");
          setStatus("error");
        });

        const v = videoRef.current;
        if (v) {
          v.srcObject = stream;
          if (v.readyState >= 2) setVideoReady(true);
          else
            v.addEventListener("loadeddata", () => setVideoReady(true), {
              once: true,
            });
          await v.play().catch(() => undefined);
        }
        setFacing(want);
        setStatus("ready");

        const devices = await navigator.mediaDevices.enumerateDevices();
        if (id === requestId.current) {
          setCanSwitch(
            devices.filter((d) => d.kind === "videoinput").length > 1,
          );
        }
        return "ok";
      } catch (err) {
        if (id !== requestId.current) return "cancelled";
        setError(mapError(err));
        setStatus("error");
        return "error";
      }
    },
    [release],
  );

  const start = useCallback(() => open(facingRef.current), [open]);

  const stop = useCallback(() => {
    requestId.current++;
    release();
    setVideoReady(false);
    setCanSwitch(false);
    setNotice(null);
    setError(null);
    setStatus("idle");
  }, [release]);

  const switchCamera = useCallback(async () => {
    const prev = facingRef.current;
    const next: Facing = prev === "user" ? "environment" : "user";
    const result = await open(next);
    if (result === "error") {
      if ((await open(prev)) === "ok") {
        setNotice(
          "Kamera itu tidak bisa dipakai, jadi kembali ke kamera sebelumnya.",
        );
      }
    }
  }, [open]);

  const capture = useCallback(async (aspect: number): Promise<Blob> => {
    const v = videoRef.current;
    if (!v || !v.videoWidth || !v.videoHeight)
      throw new Error("Kamera belum siap");

    const vw = v.videoWidth;
    const vh = v.videoHeight;
    let sw = vw;
    let sh = vw / aspect;
    if (sh > vh) {
      sh = vh;
      sw = vh * aspect;
    }
    const scale = Math.min(1, MAX_CAPTURE_WIDTH / sw);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(sw * scale);
    canvas.height = Math.round(sh * scale);

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas tidak tersedia");
    if (facingRef.current === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(
      v,
      (vw - sw) / 2,
      (vh - sh) / 2,
      sw,
      sh,
      0,
      0,
      canvas.width,
      canvas.height,
    );

    return new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Gagal membuat gambar"))),
        "image/jpeg",
        JPEG_QUALITY,
      ),
    );
  }, []);

  useEffect(
    () => () => {
      requestId.current++;
      release();
    },
    [release],
  );

  return {
    videoRef,
    status,
    error,
    facing,
    canSwitch,
    videoReady,
    notice,
    start,
    stop,
    switchCamera,
    capture,
  };
}
