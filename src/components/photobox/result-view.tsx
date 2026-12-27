"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { Download, Redo2, RotateCcw, Share2, Undo2 } from "lucide-react";
import { BeautyControls } from "@/components/photobox/beauty-controls";
import { StickerLayer } from "@/components/photobox/sticker-layer";
import { Button } from "@/components/ui/button";
import {
  MAX_STICKERS,
  STICKER_PACKS,
  type StickerDef,
} from "@/config/stickers";
import type { Shot } from "@/hooks/use-photo-session";
import type { FaceSource } from "@/lib/beauty/face";
import { facesFor } from "@/lib/beauty/landmarker";
import {
  beautyActive,
  DEFAULT_BEAUTY,
  resolveBeauty,
  type BeautySetting,
} from "@/lib/beauty/params";
import { composeStrip, layoutOf } from "@/lib/photobox/compose";
import { canShareFile, downloadBlob, fileName } from "@/lib/photobox/export";
import { PHOTO_FILTERS, type FilterId } from "@/lib/photobox/filters";
import { loadSticker } from "@/lib/photobox/sticker-loader";
import {
  initialStickerState,
  stickerReducer,
  type PlacedSticker,
} from "@/lib/photobox/sticker-state";
import type { PublicTemplate } from "@/types/template";

type Base = { key: string; blob: Blob; url: string };
type Final = { key: string; items: PlacedSticker[]; blob: Blob };
type Panel = "filter" | "beauty" | "sticker";

const SCALES = [
  { value: 1, label: "Standar" },
  { value: 2, label: "Tinggi" },
] as const;

interface FacePrep {
  faces?: (FaceSource | null)[];
  error: boolean;
  missing: number;
}

/** Siapkan titik wajah untuk percantik. Gagal memuat model → percantik dilewati (error = true). */
async function prepareFaces(blobs: Blob[], active: boolean): Promise<FacePrep> {
  if (!active) return { error: false, missing: 0 };
  try {
    const faces = await facesFor(blobs);
    return { faces, error: false, missing: faces.filter((f) => !f).length };
  } catch {
    return { error: true, missing: 0 };
  }
}

export function ResultView({
  template,
  shots,
  initialFilter = "none",
  initialBeauty = DEFAULT_BEAUTY,
  onRetake,
}: {
  template: PublicTemplate;
  shots: Shot[];
  initialFilter?: FilterId;
  initialBeauty?: BeautySetting;
  onRetake: () => void;
}) {
  const [scale, setScale] = useState<1 | 2>(1);
  const [showDate, setShowDate] = useState(true);
  const [filter, setFilter] = useState<FilterId>(initialFilter);
  const [beauty, setBeauty] = useState<BeautySetting>(initialBeauty);
  const [panel, setPanel] = useState<Panel>("filter");
  const [result, setResult] = useState<Base | null>(null);
  const [final, setFinal] = useState<Final | null>(null);
  const [failed, setFailed] = useState(false);
  const [beautyNote, setBeautyNote] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [stickers, dispatch] = useReducer(stickerReducer, initialStickerState);
  const uid = useRef(0);

  const { items, selected } = stickers;
  const params = useMemo(() => resolveBeauty(beauty), [beauty]);
  const wantBeauty = beautyActive(params);
  const key = `${scale}-${showDate}-${filter}-${beauty.preset}-${beauty.strength}`;
  const L = layoutOf(template);

  // 1) Strip dasar (foto + percantik + filter + bingkai), tanpa stiker. Stiker digambar DOM di atasnya selama mengedit.
  useEffect(() => {
    let cancelled = false;
    const blobs = shots.map((s) => s.blob);
    (async () => {
      const prep = await prepareFaces(blobs, wantBeauty);
      const blob = await composeStrip(blobs, template, {
        scale,
        showDate,
        filter,
        beauty: prep.faces ? params : undefined,
        faces: prep.faces,
      });
      if (cancelled) return;
      setFailed(false);
      setBeautyNote(
        prep.error
          ? "Percantik belum tersedia (berkas model belum terpasang). Foto ditampilkan tanpa efek percantik."
          : prep.missing > 0
            ? `Wajah tidak terdeteksi di ${prep.missing} dari ${blobs.length} foto, jadi efek percantik dilewati untuk foto itu.`
            : null,
      );
      setResult({ key, blob, url: URL.createObjectURL(blob) });
    })().catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [shots, template, scale, showDate, filter, key, params, wantBeauty]);

  // Object URL lama dilepas setelah hasil baru menggantikannya.
  useEffect(
    () => () => (result ? URL.revokeObjectURL(result.url) : undefined),
    [result],
  );

  // 2) Hasil akhir bersama stiker untuk diunduh/dibagikan. Ditunda sebentar agar tidak menyusun ulang di tiap gerakan.
  useEffect(() => {
    if (items.length === 0) return;
    let cancelled = false;
    const blobs = shots.map((s) => s.blob);
    const timer = setTimeout(() => {
      (async () => {
        const prep = await prepareFaces(blobs, wantBeauty);
        const blob = await composeStrip(blobs, template, {
          scale,
          showDate,
          filter,
          beauty: prep.faces ? params : undefined,
          faces: prep.faces,
          stickers: items,
        });
        if (!cancelled) setFinal({ key, items, blob });
      })().catch(() => !cancelled && setFailed(true));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    shots,
    template,
    scale,
    showDate,
    filter,
    key,
    items,
    params,
    wantBeauty,
  ]);

  const baseBusy = !result || result.key !== key;
  const exportBlob =
    items.length === 0
      ? result && result.key === key
        ? result.blob
        : null
      : final && final.key === key && final.items === items
        ? final.blob
        : null;

  const name = fileName(template.slug);
  const file = useMemo(
    () =>
      exportBlob ? new File([exportBlob], name, { type: "image/png" }) : null,
    [exportBlob, name],
  );
  const shareable = file ? canShareFile(file) : false;

  const addSticker = useCallback(
    async (def: StickerDef) => {
      setMessage(null);
      try {
        const { ratio } = await loadSticker(def.src);
        const n = uid.current++;
        const o = (n % 6) * 16 - 40; // geser sedikit agar stiker baru tidak menumpuk persis
        dispatch({
          type: "add",
          item: {
            uid: `s${n}`,
            src: def.src,
            name: def.name,
            ratio,
            x: L.width / 2 + o,
            y: L.height / 2 + o,
            size: 140,
            rot: 0,
            flip: false,
          },
        });
      } catch {
        setMessage("Stiker gagal dimuat. Coba lagi.");
      }
    },
    [L.width, L.height],
  );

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
          : baseBusy
            ? wantBeauty
              ? "Menyiapkan efek wajah dan menyusun photostrip…"
              : "Menyusun photostrip…"
            : "Photostrip-mu sudah jadi! Kamera sudah dimatikan."}
      </p>

      <div role="group" aria-label="Alat hias" className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={panel === "filter" ? "default" : "outline"}
          aria-pressed={panel === "filter"}
          onClick={() => setPanel("filter")}
        >
          Filter
        </Button>
        <Button
          size="sm"
          variant={panel === "beauty" ? "default" : "outline"}
          aria-pressed={panel === "beauty"}
          onClick={() => setPanel("beauty")}
        >
          Percantik{wantBeauty ? " ✓" : ""}
        </Button>
        <Button
          size="sm"
          variant={panel === "sticker" ? "default" : "outline"}
          aria-pressed={panel === "sticker"}
          onClick={() => setPanel("sticker")}
        >
          Stiker{items.length ? ` (${items.length})` : ""}
        </Button>
      </div>

      {panel === "filter" && (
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
      )}

      {panel === "beauty" && (
        <BeautyControls
          value={beauty}
          onChange={setBeauty}
          status={wantBeauty ? (baseBusy ? "loading" : "ready") : "idle"}
          note={wantBeauty && !baseBusy ? beautyNote : null}
        />
      )}

      {panel === "sticker" && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Pilih stiker"
              className="-mx-1 flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 py-1"
            >
              {STICKER_PACKS.flatMap((p) => p.stickers).map((def) => (
                <button
                  key={def.id}
                  type="button"
                  disabled={items.length >= MAX_STICKERS}
                  aria-label={`Tambah stiker ${def.name}`}
                  onClick={() => void addSticker(def)}
                  className="size-14 shrink-0 rounded-lg border-2 border-border bg-card p-1.5 hover:bg-muted disabled:opacity-50"
                >
                  <img
                    src={def.src}
                    alt=""
                    draggable={false}
                    className="size-full object-contain"
                  />
                </button>
              ))}
            </div>
            <Button
              size="icon"
              variant="outline"
              aria-label="Urungkan"
              disabled={!stickers.past.length}
              onClick={() => dispatch({ type: "undo" })}
            >
              <Undo2 aria-hidden />
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label="Kembalikan"
              disabled={!stickers.future.length}
              onClick={() => dispatch({ type: "redo" })}
            >
              <Redo2 aria-hidden />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {items.length >= MAX_STICKERS
              ? `Batas ${MAX_STICKERS} stiker tercapai.`
              : "Ketuk stiker untuk memilih, seret untuk memindah. Tarik pojok kanan bawah untuk mengubah ukuran dan memutar (di layar sentuh bisa dicubit)."}
          </p>
        </div>
      )}

      <div aria-busy={baseBusy} className="flex justify-center">
        {result ? (
          <div className="relative w-fit max-w-full">
            <img
              src={result.url}
              alt={`Hasil photostrip ${template.name}`}
              draggable={false}
              className="block h-auto max-h-[75svh] w-auto max-w-full rounded-lg border-2 border-border shadow-soft data-[busy=true]:opacity-60"
              data-busy={baseBusy}
            />
            <StickerLayer
              width={L.width}
              height={L.height}
              items={items}
              selected={selected}
              dispatch={dispatch}
            />
          </div>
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
          disabled={!exportBlob}
          onClick={() => exportBlob && downloadBlob(exportBlob, name)}
        >
          <Download aria-hidden /> Unduh
        </Button>
        {shareable && (
          <Button
            variant="secondary"
            className="flex-1"
            disabled={!exportBlob}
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
