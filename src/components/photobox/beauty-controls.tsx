"use client";

import { Button } from "@/components/ui/button";
import type { BeautyStatus } from "@/hooks/use-filter-preview";
import { BEAUTY_PRESETS, type BeautySetting } from "@/lib/beauty/params";

const STATUS_TEXT: Record<BeautyStatus, string | null> = {
  idle: null,
  ready: null,
  loading: "Memuat model wajah… Pertama kali butuh beberapa detik.",
  noface:
    "Wajah belum terdeteksi. Hadapkan wajah ke kamera dan pastikan cukup terang.",
  error: "Percantik belum tersedia: berkas model belum terpasang.",
  unsupported: "Perangkat ini belum mendukung efek percantik (butuh WebGL2).",
};

export function BeautyControls({
  value,
  onChange,
  status,
  note,
}: {
  value: BeautySetting;
  onChange: (v: BeautySetting) => void;
  status: BeautyStatus;
  /** Pesan khusus yang menggantikan teks status. */
  note?: string | null;
}) {
  const pct = Math.round(value.strength * 100);
  const text = note ?? STATUS_TEXT[status];
  return (
    <div className="flex flex-col gap-3">
      <div
        role="group"
        aria-label="Tingkat percantik"
        className="flex flex-wrap gap-2"
      >
        {BEAUTY_PRESETS.map((p) => (
          <Button
            key={p.id}
            size="sm"
            variant={value.preset === p.id ? "default" : "outline"}
            aria-pressed={value.preset === p.id}
            onClick={() => onChange({ ...value, preset: p.id })}
          >
            {p.label}
          </Button>
        ))}
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
        Kekuatan
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={pct}
          disabled={value.preset === "off"}
          onChange={(e) =>
            onChange({ ...value, strength: Number(e.target.value) / 100 })
          }
          aria-valuetext={`${pct} persen`}
          className="h-11 min-w-0 flex-1 accent-primary disabled:opacity-50"
        />
        <span className="w-12 text-right tabular-nums">{pct}%</span>
      </label>
      {text && (
        <p role="status" className="text-sm text-muted-foreground">
          {text}
        </p>
      )}
    </div>
  );
}
