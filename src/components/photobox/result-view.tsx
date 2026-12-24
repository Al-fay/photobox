"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, RotateCcw, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Shot } from "@/hooks/use-photo-session";
import { composeStrip, layoutOf } from "@/lib/photobox/compose";
import { canShareFile, downloadBlob, fileName } from "@/lib/photobox/export";
import { PHOTO_FILTERS, type FilterId } from "@/lib/photobox/filters";
import type { PublicTemplate } from "@/types/template";

type Result = { key: string; blob: Blob; url: string };
const SCALES = [
  { value: 1, label: "Standar" },
  { value: 2, label: "Tinggi" },
] as const;

export function ResultView({
  template,
  shots,
  initialFilter = "none",
  onRetake,
}: {
  template: PublicTemplate;
  shots: Shot[];
  initialFilter?: FilterId;
  onRetake: () => void;
}) {
  const [scale, setScale] = useState<1 | 2>(1);
  const [showDate, setShowDate] = useState(true);
  const [filter, setFilter] = useState<FilterId>(initialFilter);
  const [result, setResult] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const key = `${scale}-${showDate}-${filter}`;
  const L = layoutOf(template);

  useEffect(() => {
    let cancelled = false;
    composeStrip(
      shots.map((s) => s.blob),
      template,
      { scale, showDate, filter },
    )
      .then((blob) => {
        if (cancelled) return;
        setFailed(false);
        setResult({ key, blob, url: URL.createObjectURL(blob) });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [shots, template, scale, showDate, filter, key]);

  useEffect(
    () => () => (result ? URL.revokeObjectURL(result.url) : undefined),
    [result],
  );

  const name = fileName(template.slug);
  const file = useMemo(
    () =>
      result ? new File([result.blob], name, { type: "image/png" }) : null,
    [result, name],
  );
  const shareable = file ? canShareFile(file) : false;
  const busy = !result || result.key !== key;

  const share = async () => {
    if (!file) return;
    setMessage(null);
    try {
      await navigator.share({ files: [file], title: template.name });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError"))
        setMessage("Foto belum bisa dibagikan. Coba unduh dulu, ya.");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-center font-semibold">
        {failed
          ? "Hasilnya gagal disusun."
          : busy
            ? "Menyusun photostrip…"
            : "Photostrip-mu sudah jadi! Kamera sudah dimatikan."}
      </p>

      <div
        role="group"
        aria-label="Filter foto"
        className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1"
      >
        {PHOTO_FILTERS.map((f) => (
          <Button
            key={f.id}
            size="sm"
            variant={filter === f.id ? "default" : "outline"}
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      <div aria-busy={busy} className="flex justify-center">
        {result ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={result.url}
            alt={`Hasil photostrip ${template.name}`}
            className="h-auto max-h-[75svh] w-auto max-w-full rounded-lg border-2 border-border shadow-soft data-[busy=true]:opacity-60"
            data-busy={busy}
          />
        ) : (
          <div
            className="w-full max-w-xs rounded-lg bg-muted motion-safe:animate-pulse"
            style={{ aspectRatio: `${L.width} / ${L.height}` }}
          />
        )}
      </div>

      <div
        role="group"
        aria-label="Ukuran hasil"
        className="flex flex-wrap gap-2"
      >
        {SCALES.map((s) => (
          <Button
            key={s.value}
            size="sm"
            variant={scale === s.value ? "default" : "outline"}
            aria-pressed={scale === s.value}
            onClick={() => setScale(s.value)}
          >
            {s.label} ({L.width * s.value}×{Math.round(L.height * s.value)})
          </Button>
        ))}
      </div>
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          checked={showDate}
          onChange={(e) => setShowDate(e.target.checked)}
          className="size-5 accent-primary"
        />
        Tampilkan tanggal
      </label>

      {message && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          {message}
        </p>
      )}

      <div className="sticky bottom-0 z-30 -mx-4 flex flex-wrap gap-2 border-t-2 border-border bg-background/90 px-4 py-3 backdrop-blur">
        <Button
          className="flex-1"
          disabled={busy || !result}
          onClick={() => result && downloadBlob(result.blob, name)}
        >
          <Download aria-hidden /> Unduh
        </Button>
        {shareable && (
          <Button
            variant="secondary"
            className="flex-1"
            disabled={busy}
            onClick={() => void share()}
          >
            <Share2 aria-hidden /> Bagikan
          </Button>
        )}
        <Button variant="outline" className="flex-1" onClick={onRetake}>
          <RotateCcw aria-hidden /> Ulangi
        </Button>
      </div>
    </div>
  );
}
