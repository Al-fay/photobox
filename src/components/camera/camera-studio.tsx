"use client";

import Link from "next/link";
import { useEffect } from "react";
import {
  Camera,
  CameraOff,
  Loader2,
  ShieldCheck,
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
  const session = usePhotoSession({
    frames: template.frames,
    aspect,
    capture,
    onComplete: stopCamera,
  });
  const { cancel, reset } = session;

  // Kamera mati/error di tengah sesi: batalkan sesi.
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

      {/* Elemen video selalu ada di DOM agar stream bisa dipasang; hanya tampil saat kamera siap. */}
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-xl border-2 border-foreground/80 bg-black shadow-soft",
          view !== "live" && "hidden",
        )}
        style={{ aspectRatio: aspect }}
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
            className="grid gap-2"
            style={{
              gridTemplateColumns: `repeat(${template.frames}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: template.frames }, (_, i) => {
              const shot = session.shots[i];
              return (
                <li
                  key={i}
                  className="relative overflow-hidden rounded-md border-2 border-border bg-muted"
                  style={{ aspectRatio: aspect }}
                >
                  {shot ? (
                    // eslint-disable-next-line @next/next/no-img-element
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
            {running ? (
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:flex-1"
                onClick={cancel}
              >
                <X aria-hidden /> Batal
              </Button>
            ) : (
              <Button
                size="lg"
                className="w-full sm:flex-1"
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
                size="lg"
                disabled={running}
                onClick={() => void switchCamera()}
                className="w-full sm:w-auto"
              >
                <SwitchCamera aria-hidden /> Ganti kamera
              </Button>
            )}

            <Button
              variant="ghost"
              className="w-full sm:w-auto sm:mx-auto"
              onClick={leave}
            >
              <CameraOff aria-hidden /> Matikan kamera
            </Button>
          </div>
        </>
      )}

      {view === "review" && (
        <ResultView
          template={template}
          shots={session.shots}
          onRetake={retakeAll}
        />
      )}
    </section>
  );
}
