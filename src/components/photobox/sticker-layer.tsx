"use client";

import {
  useEffect,
  useRef,
  type Dispatch,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ArrowDownToLine,
  ArrowUpToLine,
  FlipHorizontal2,
  MoveDiagonal2,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  PlacedSticker,
  StickerAction,
} from "@/lib/photobox/sticker-state";

const MIN_SIZE = 56;
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

type Gesture =
  | {
      kind: "drag";
      uid: string;
      sx: number;
      sy: number;
      ox: number;
      oy: number;
      begun: boolean;
    }
  | {
      kind: "handle";
      uid: string;
      cx: number;
      cy: number;
      d0: number;
      a0: number;
      size0: number;
      rot0: number;
      begun: boolean;
    }
  | {
      kind: "pinch";
      uid: string;
      d0: number;
      a0: number;
      size0: number;
      rot0: number;
      mx: number;
      my: number;
      ox: number;
      oy: number;
      begun: boolean;
    };

interface Props {
  /** Ukuran strip dalam satuan logis (sama dengan layoutOf). */
  width: number;
  height: number;
  items: PlacedSticker[];
  selected: string | null;
  dispatch: Dispatch<StickerAction>;
}

/**
 * Lapisan edit di atas pratinjau strip. Lapisan bawah menggambar stiker (dipotong di tepi strip, sama seperti hasil ekspor);
 * lapisan atas menangani sentuhan, keyboard, dan pegangan (tidak dipotong, supaya pegangan di tepi tetap terlihat).
 */
export function StickerLayer({
  width,
  height,
  items,
  selected,
  dispatch,
}: Props) {
  const box = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<Gesture | null>(null);
  const latest = useRef(items);
  const lastKey = useRef(0);

  useEffect(() => {
    latest.current = items;
  });

  const unit = () => width / box.current!.getBoundingClientRect().width; // satuan logis per piksel layar
  const find = (uid: string) => latest.current.find((i) => i.uid === uid);

  const startDrag = (uid: string, x: number, y: number) => {
    const it = find(uid);
    if (it)
      gesture.current = {
        kind: "drag",
        uid,
        sx: x,
        sy: y,
        ox: it.x,
        oy: it.y,
        begun: false,
      };
  };

  const startPinch = (uid: string) => {
    const it = find(uid);
    const [p, q] = [...pointers.current.values()];
    if (!it || !p || !q) return;
    gesture.current = {
      kind: "pinch",
      uid,
      begun: false,
      d0: Math.max(Math.hypot(q.x - p.x, q.y - p.y), 1),
      a0: Math.atan2(q.y - p.y, q.x - p.x),
      size0: it.size,
      rot0: it.rot,
      mx: (p.x + q.x) / 2,
      my: (p.y + q.y) / 2,
      ox: it.x,
      oy: it.y,
    };
  };

  const begin = (g: Gesture) => {
    if (!g.begun) {
      g.begun = true;
      dispatch({ type: "snapshot" });
    }
  };

  function onBodyDown(e: ReactPointerEvent<HTMLElement>, uid: string) {
    e.stopPropagation();
    dispatch({ type: "select", uid });
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) startDrag(uid, e.clientX, e.clientY);
    else if (pointers.current.size === 2) startPinch(uid);
  }

  function onBodyMove(e: ReactPointerEvent<HTMLElement>) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;
    const u = unit();
    if (g.kind === "drag" && pointers.current.size === 1) {
      const dx = (e.clientX - g.sx) * u;
      const dy = (e.clientY - g.sy) * u;
      if (!g.begun && Math.hypot(dx, dy) < 3 * u) return; // ketukan biasa tidak dihitung sebagai geseran
      begin(g);
      dispatch({
        type: "patch",
        uid: g.uid,
        patch: {
          x: clamp(g.ox + dx, 0, width),
          y: clamp(g.oy + dy, 0, height),
        },
      });
    } else if (g.kind === "pinch" && pointers.current.size === 2) {
      const [p, q] = [...pointers.current.values()];
      begin(g);
      dispatch({
        type: "patch",
        uid: g.uid,
        patch: {
          size: clamp(
            (g.size0 * Math.hypot(q.x - p.x, q.y - p.y)) / g.d0,
            MIN_SIZE,
            width * 1.2,
          ),
          rot: g.rot0 + Math.atan2(q.y - p.y, q.x - p.x) - g.a0,
          x: clamp(g.ox + ((p.x + q.x) / 2 - g.mx) * u, 0, width),
          y: clamp(g.oy + ((p.y + q.y) / 2 - g.my) * u, 0, height),
        },
      });
    }
  }

  function onBodyUp(e: ReactPointerEvent<HTMLElement>) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) gesture.current = null;
    else if (pointers.current.size === 1 && gesture.current?.kind === "pinch") {
      const [p] = [...pointers.current.values()];
      startDrag(gesture.current.uid, p.x, p.y); // lepas satu jari: lanjut menggeser dengan jari yang tersisa
    }
  }

  function onHandleDown(e: ReactPointerEvent<HTMLElement>, uid: string) {
    e.stopPropagation();
    e.preventDefault();
    const it = find(uid);
    if (!it) return;
    const r = box.current!.getBoundingClientRect();
    const u = width / r.width;
    const cx = r.left + it.x / u;
    const cy = r.top + it.y / u;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = {
      kind: "handle",
      uid,
      cx,
      cy,
      d0: Math.max(Math.hypot(dx, dy), 1),
      a0: Math.atan2(dy, dx),
      size0: it.size,
      rot0: it.rot,
      begun: false,
    };
  }

  function onHandleMove(e: ReactPointerEvent<HTMLElement>) {
    const g = gesture.current;
    if (
      !g ||
      g.kind !== "handle" ||
      !e.currentTarget.hasPointerCapture(e.pointerId)
    )
      return;
    const dx = e.clientX - g.cx;
    const dy = e.clientY - g.cy;
    begin(g);
    dispatch({
      type: "patch",
      uid: g.uid,
      patch: {
        size: clamp(
          (g.size0 * Math.hypot(dx, dy)) / g.d0,
          MIN_SIZE,
          width * 1.2,
        ),
        rot: g.rot0 + Math.atan2(dy, dx) - g.a0,
      },
    });
  }

  function onKey(e: KeyboardEvent<HTMLElement>, it: PlacedSticker) {
    const step = e.shiftKey ? 24 : 6;
    const patch = (p: Partial<PlacedSticker>) => {
      const now = Date.now();
      if (now - lastKey.current > 800) dispatch({ type: "snapshot" }); // satu langkah riwayat per rangkaian tombol
      lastKey.current = now;
      dispatch({ type: "patch", uid: it.uid, patch: p });
    };
    switch (e.key) {
      case "ArrowLeft":
        patch({ x: clamp(it.x - step, 0, width) });
        break;
      case "ArrowRight":
        patch({ x: clamp(it.x + step, 0, width) });
        break;
      case "ArrowUp":
        patch({ y: clamp(it.y - step, 0, height) });
        break;
      case "ArrowDown":
        patch({ y: clamp(it.y + step, 0, height) });
        break;
      case "+":
      case "=":
        patch({ size: clamp(it.size * 1.1, MIN_SIZE, width * 1.2) });
        break;
      case "-":
      case "_":
        patch({ size: clamp(it.size / 1.1, MIN_SIZE, width * 1.2) });
        break;
      case "r":
      case "R":
        patch({ rot: it.rot + (e.shiftKey ? -1 : 1) * (Math.PI / 12) });
        break;
      case "Delete":
      case "Backspace":
        dispatch({ type: "remove", uid: it.uid });
        break;
      case "Escape":
        dispatch({ type: "select", uid: null });
        e.currentTarget.blur();
        break;
      default:
        return;
    }
    e.preventDefault();
  }

  const place = (it: PlacedSticker) => ({
    left: `${(it.x / width) * 100}%`,
    top: `${(it.y / height) * 100}%`,
    width: `${(it.size / width) * 100}%`,
    aspectRatio: String(it.ratio),
    transform: `translate(-50%, -50%) rotate(${it.rot}rad)`,
  });
  const current = items.find((i) => i.uid === selected);

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {items.map((it) => (
          <div key={it.uid} className="absolute" style={place(it)}>
            <img
              src={it.src}
              alt=""
              draggable={false}
              className={cn("size-full select-none", it.flip && "-scale-x-100")}
            />
          </div>
        ))}
      </div>

      <div
        ref={box}
        className="absolute inset-0"
        onPointerDown={(e) => {
          if (e.target === e.currentTarget)
            dispatch({ type: "select", uid: null });
        }}
      >
        {items.map((it) => {
          const isSel = it.uid === selected;
          return (
            <div key={it.uid} className="absolute" style={place(it)}>
              <div
                role="button"
                tabIndex={0}
                aria-pressed={isSel}
                aria-label={`Stiker ${it.name}. Panah untuk memindah, plus dan minus untuk ukuran, R untuk memutar, Delete untuk menghapus.`}
                onFocus={() => dispatch({ type: "select", uid: it.uid })}
                onKeyDown={(e) => onKey(e, it)}
                onPointerDown={(e) => onBodyDown(e, it.uid)}
                onPointerMove={onBodyMove}
                onPointerUp={onBodyUp}
                onPointerCancel={onBodyUp}
                className={cn(
                  "absolute inset-0 cursor-grab touch-none rounded-sm active:cursor-grabbing",
                  isSel && "outline-2 outline-dashed outline-primary",
                )}
              />
              {isSel && (
                <>
                  <div
                    aria-hidden
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      dispatch({ type: "remove", uid: it.uid });
                    }}
                    className="absolute -top-4 -left-4 flex size-8 cursor-pointer items-center justify-center rounded-full border-2 border-foreground bg-card text-foreground shadow-pop"
                  >
                    <X className="size-4" />
                  </div>
                  <div
                    aria-hidden
                    onPointerDown={(e) => onHandleDown(e, it.uid)}
                    onPointerMove={onHandleMove}
                    onPointerUp={() => (gesture.current = null)}
                    onPointerCancel={() => (gesture.current = null)}
                    className="absolute -right-4 -bottom-4 flex size-8 cursor-nwse-resize touch-none items-center justify-center rounded-full border-2 border-foreground bg-primary text-primary-foreground shadow-pop"
                  >
                    <MoveDiagonal2 className="size-4" />
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {current && (
        <div
          role="toolbar"
          aria-label="Atur stiker terpilih"
          className="absolute top-2 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full border-2 border-border bg-background/95 p-1 shadow-soft"
        >
          <Button
            size="icon"
            variant="ghost"
            aria-label="Cerminkan stiker"
            onClick={() => dispatch({ type: "flip", uid: current.uid })}
          >
            <FlipHorizontal2 aria-hidden />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Bawa ke depan"
            onClick={() =>
              dispatch({ type: "order", uid: current.uid, dir: 1 })
            }
          >
            <ArrowUpToLine aria-hidden />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Kirim ke belakang"
            onClick={() =>
              dispatch({ type: "order", uid: current.uid, dir: -1 })
            }
          >
            <ArrowDownToLine aria-hidden />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Hapus stiker"
            onClick={() => dispatch({ type: "remove", uid: current.uid })}
          >
            <Trash2 aria-hidden />
          </Button>
        </div>
      )}
    </>
  );
}
