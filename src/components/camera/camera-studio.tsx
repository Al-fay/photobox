"use client";
import Link from "next/link";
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
import { FRAME_ASPECT } from "@/config/photobox";
import { useCamera, useCameraSupport } from "@/hooks/use-camera";
import { cn } from "@/lib/utils";
import type { PublicTemplate } from "@/types/template";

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
  } = useCamera();

  const view =
    status === "error"
      ? "error"
      : status === "requesting"
        ? "requesting"
        : status === "ready"
          ? "live"
          : "intro";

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
            Kamera baru menyala setelah kamu menekan tombol di bawah. Template
            ini berisi {template.frames} foto.
          </p>
          <p className="flex items-start gap-2 text-left text-sm text-muted-foreground">
            <ShieldCheck
              aria-hidden
              className="mt-0.5 size-5 shrink-0 text-primary"
            />
            Foto diproses di perangkatmu dan tidak diunggah ke server. Kamera
            dimatikan otomatis saat kamu keluar dari halaman ini.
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
          <Button variant="ghost" onClick={stopCamera}>
            Batal
          </Button>
        </div>
      )}

      {view === "error" && cameraError && (
        <CameraProblem code={cameraError} onRetry={() => void startCamera()} />
      )}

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
      </div>

      {view === "live" && (
        <>
          <p role="status" className="text-center font-semibold">
            {videoReady
              ? "Kamera siap. Atur posisimu di dalam bingkai."
              : "Menyiapkan kamera…"}
          </p>
          {notice && (
            <p
              role="status"
              className="text-center text-sm text-muted-foreground"
            >
              {notice}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            {canSwitch && (
              <Button
                variant="secondary"
                size="lg"
                className="flex-1"
                onClick={() => void switchCamera()}
              >
                <SwitchCamera aria-hidden /> Ganti kamera
              </Button>
            )}
            <Button
              variant="outline"
              size="lg"
              className="flex-1"
              onClick={stopCamera}
            >
              <CameraOff aria-hidden /> Matikan kamera
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
