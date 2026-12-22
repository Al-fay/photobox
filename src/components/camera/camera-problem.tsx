import { CameraErrorCode } from "@/hooks/use-camera";
import { CameraOff, RefreshCw } from "lucide-react";
import { Button } from "../ui/button";
import Link from "next/link";

const MESSAGES: Record<
  CameraErrorCode,
  { title: string; hint: string; retry: boolean }
> = {
  insecure: {
    title: "Kamera butuh koneksi aman",
    hint: "Buka website ini lewat alamat https:// (atau localhost saat pengembangan). Di alamat http:// biasa, browser memblokir kamera.",
    retry: false,
  },
  unsupported: {
    title: "Browser ini belum mendukung kamera",
    hint: "Coba buka lewat Chrome, Safari, Firefox, atau Edge versi terbaru.",
    retry: false,
  },
  denied: {
    title: "Izin kamera ditolak",
    hint: "Izinkan akses Kamera untuk website ini lewat pengaturan situs di browser-mu, lalu tekan Coba lagi.",
    retry: true,
  },
  "not-found": {
    title: "Kamera tidak ditemukan",
    hint: "Pastikan perangkatmu punya kamera yang aktif, lalu coba lagi.",
    retry: true,
  },
  "in-use": {
    title: "Kamera sedang dipakai aplikasi lain",
    hint: "Tutup aplikasi atau tab lain yang memakai kamera, lalu tekan Coba lagi.",
    retry: true,
  },
  ended: {
    title: "Kamera berhenti tiba-tiba",
    hint: "Mungkin kamera dicabut atau dipakai aplikasi lain. Tekan Coba lagi untuk menyalakannya.",
    retry: true,
  },
  unknown: {
    title: "Kamera belum bisa dinyalakan",
    hint: "Terjadi kendala tak terduga. Coba lagi, atau muat ulang halaman.",
    retry: true,
  },
};

export function CameraProblem({
  code,
  onRetry,
}: {
  code: CameraErrorCode;
  onRetry?: () => void;
}) {
  const m = MESSAGES[code];
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-xl border-2 border-border bg-card p-6 text-center shadow-soft"
    >
      <CameraOff aria-hidden className="size-10 text-destructive" />
      <p className="text-lg font-semibold">{m.title}</p>
      <p className="text-sm text-muted-foreground text-pretty">{m.hint}</p>{" "}
      <div className="flex flex-wrap justify-center gap-3">
        {m.retry && onRetry && (
          <Button onClick={onRetry}>
            <RefreshCw aria-hidden /> Coba lagi
          </Button>
        )}
        <Button asChild variant="outline">
          <Link href="/templates">Pilih template lain</Link>
        </Button>
      </div>
    </div>
  );
}
