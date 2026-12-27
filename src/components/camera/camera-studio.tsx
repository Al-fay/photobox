"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Loader2,
  ShieldCheck,
  Sparkles,
  SwitchCamera,
  X,
} from "lucide-react";
import { CameraProblem } from "@/components/camera/camera-problem";
import { PhotostripPreview } from "@/components/photobox/photostrip-preview";
import { Button } from "@/components/ui/button";
import { COUNTDOWN_SECONDS, FRAME_ASPECT } from "@/config/photobox";
import { useCamera, useCameraSupport } from "@/hooks/use-camera";
import { usePhotoSession } from "@/hooks/use-photo-session";
import { cn } from "@/lib/utils";
import type { PublicTemplate } from "@/types/template";
import { ResultView } from "../photobox/result-view";
import {
  useFilterPreview,
  type BeautyStatus,
} from "@/hooks/use-filter-preview";
import { PHOTO_FILTERS, type FilterId } from "@/lib/photobox/filters";
import { BeautyControls } from "@/components/photobox/beauty-controls";
import {
  BEAUTY_PRESETS,
  DEFAULT_BEAUTY,
  beautyActive,
  resolveBeauty,
  type BeautySetting,
} from "@/lib/beauty/params";

export function CameraStudio({ template }: { template: PublicTemplate }) {
  const aspect = FRAME_ASPECT[template.layout];
  const support = useCameraSupport();
  const {
    videoRef,
    status,
    error: cameraError,
    facing,
    canSwitch,
    videoReady,
    notice,
    start: startCamera,
    stop: stopCamera,
    switchCamera,
    capture,
  } = useCamera();
  const [filter, setFilter] = useState<FilterId>("none");
  const previewRef = useRef<HTMLCanvasElement>(null);
  const [beauty, setBeauty] = useState<BeautySetting>(DEFAULT_BEAUTY);
  const [beautyOpen, setBeautyOpen] = useState(false);
  const [beautyStatus, setBeautyStatus] = useState<BeautyStatus>("idle");
  const beautyParams = useMemo(() => resolveBeauty(beauty), [beauty]);
  const beautyOn = beautyActive(beautyParams);
  const session = usePhotoSession({
    frames: template.frames,
    aspect,
    capture,
    filter,
    beauty: beautyParams,
    mirrored: facing === "user",
    onComplete: stopCamera,
  });
  const { cancel, reset } = session;

  useEffect(() => {
    if (status !== "ready") cancel();
  }, [status, cancel]);

  const running = session.phase === "running";
  const done = session.phase === "done";
  const view = done
    ? "review"
    : status === "error"
      ? "error"
      : status === "requesting"
        ? "requesting"
        : status === "ready"
          ? "live"
          : "intro";

  useFilterPreview({
    videoRef,
    canvasRef: previewRef,
    filter,
    aspect,
    enabled: view === "live",
    beauty: beautyParams,
    onStatus: setBeautyStatus,
  });

  const leave = () => {
    cancel();
    stopCamera();
    reset();
  };
  const retakeAll = () => {
    reset();
    void startCamera();
  };

  return (
    <section
      aria-labelledby="studio-judul"
      className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 py-6"
    >
      <div className="flex items-center justify-between gap-2">
        <h1 id="studio-judul" className="text-2xl font-bold">
          {template.name}
        </h1>
        <Button asChild variant="ghost" size="sm">
          <Link href="/templates">
            <X aria-hidden /> Keluar
          </Link>
        </Button>
      </div>

      {view === "intro" && (
        <div className="flex flex-col items-center gap-5 rounded-xl border-2 border-border bg-card p-6 text-center shadow-soft">
          <PhotostripPreview template={template} />
          <p className="text-pretty">
            Kamera baru menyala setelah kamu menekan tombol di bawah. Kamu akan
            berfoto {template.frames} kali, masing-masing dengan hitung mundur{" "}
            {COUNTDOWN_SECONDS} detik.
          </p>
          <p className="flex items-start gap-2 text-left text-sm text-muted-foreground">
            <ShieldCheck
              aria-hidden
              className="mt-0.5 size-5 shrink-0 text-primary"
            />
            Foto diproses di perangkatmu dan tidak diunggah ke server. Kamera
            dimatikan otomatis saat sesi selesai atau kamu keluar.
          </p>
          {support === "ok" ? (
            <Button size="lg" onClick={() => void startCamera()}>
              <Camera aria-hidden /> Aktifkan kamera
            </Button>
          ) : (
            <CameraProblem code={support} />
          )}
        </div>
      )}

      {view === "requesting" && (
        <div
          role="status"
          className="flex flex-col items-center gap-3 rounded-xl border-2 border-border bg-card p-8 text-center shadow-soft"
        >
          <Loader2
            aria-hidden
            className="size-10 animate-spin text-primary motion-reduce:animate-none"
          />
          <p className="font-semibold">Menunggu izin kamera…</p>
          <p className="text-sm text-muted-foreground">
            Pilih “Izinkan” saat browser bertanya.
          </p>
          <Button variant="ghost" onClick={leave}>
            Batal
          </Button>
        </div>
      )}

      {view === "error" && cameraError && (
        <CameraProblem code={cameraError} onRetry={() => void startCamera()} />
      )}

      <div
        className={cn(
          "relative mx-auto w-full overflow-hidden rounded-xl border-2 border-foreground/80 bg-black shadow-soft",
          view !== "live" && "hidden",
        )}
        style={{ aspectRatio: aspect, maxWidth: `calc(46svh * ${aspect})` }}
      >
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          aria-label="Pratinjau kamera"
          className={cn(
            "size-full object-cover",
            facing === "user" && "-scale-x-100",
          )}
        />
        <canvas
          ref={previewRef}
          aria-hidden
          className={cn(
            "absolute inset-0 size-full",
            facing === "user" && "-scale-x-100",
            filter === "none" && "hidden",
          )}
        />
        {!running && (
          <div className="flex flex-col gap-2">
            <Button
              size="sm"
              variant={beautyOn ? "default" : "outline"}
              className="w-fit"
              aria-expanded={beautyOpen}
              aria-controls="percantik-panel"
              onClick={() => setBeautyOpen((o) => !o)}
            >
              <Sparkles aria-hidden /> Percantik
              {beautyOn
                ? `: ${BEAUTY_PRESETS.find((p) => p.id === beauty.preset)?.label}`
                : ""}
            </Button>
            {beautyOpen && (
              <div
                id="percantik-panel"
                className="rounded-xl border-2 border-border bg-card p-3"
              >
                <BeautyControls
                  value={beauty}
                  onChange={setBeauty}
                  status={beautyStatus}
                />
              </div>
            )}
          </div>
        )}

        {running && session.count !== null && (
          <div
            aria-hidden
            className="absolute inset-0 flex items-center justify-center bg-black/25"
          >
            <span
              key={session.count}
              className="font-display text-9xl font-bold text-white drop-shadow-lg motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-50"
            >
              {session.count}
            </span>
          </div>
        )}
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 bg-white transition-opacity duration-100 motion-reduce:hidden",
            session.flash ? "opacity-90" : "opacity-0",
          )}
        />
      </div>

      {view === "live" && (
        <>
          <p role="status" className="text-center font-semibold">
            {running
              ? `Foto ${session.current} dari ${template.frames}`
              : videoReady
                ? "Sudah pas? Tekan Mulai."
                : "Menyiapkan kamera…"}
            {running && session.count !== null && (
              <span className="sr-only">, {session.count}</span>
            )}
          </p>

          <ol
            aria-label="Foto yang sudah diambil"
            className="flex justify-center gap-2"
          >
            {Array.from({ length: template.frames }, (_, i) => {
              const shot = session.shots[i];
              return (
                <li
                  key={i}
                  className="relative h-16 overflow-hidden rounded-md border-2 border-border bg-muted"
                  style={{ aspectRatio: aspect }}
                >
                  {shot ? (
                    <img
                      src={shot.url}
                      alt={`Foto ${i + 1}`}
                      className="size-full object-cover"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-muted-foreground">
                      {i + 1}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>

          {(notice || session.error) && (
            <p
              role="status"
              className="text-center text-sm text-muted-foreground"
            >
              {notice ?? session.error}
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
            <div className="sticky bottom-0 z-30 -mx-4 flex flex-wrap gap-2 border-t-2 border-border bg-background/90 px-4 py-3 backdrop-blur">
              {running ? (
                <Button variant="outline" className="flex-1" onClick={cancel}>
                  <X aria-hidden /> Batal
                </Button>
              ) : (
                <Button
                  className="flex-1"
                  disabled={!videoReady}
                  onClick={() => void session.start()}
                >
                  <Camera aria-hidden />{" "}
                  {videoReady
                    ? `Mulai (${template.frames} foto)`
                    : "Menyiapkan kamera…"}
                </Button>
              )}
              {canSwitch && (
                <Button
                  variant="secondary"
                  disabled={running}
                  onClick={() => void switchCamera()}
                >
                  <SwitchCamera aria-hidden /> Ganti kamera
                </Button>
              )}
              <Button variant="ghost" onClick={leave}>
                <CameraOff aria-hidden /> Matikan kamera
              </Button>
            </div>
          </div>
        </>
      )}

      {view === "review" && (
        <ResultView
          template={template}
          shots={session.shots}
          initialFilter={filter}
          initialBeauty={beauty}
          onRetake={retakeAll}
        />
      )}
    </section>
  );
}
