import { describe, expect, it } from "vitest";
import { MAX_STICKERS } from "@/config/stickers";
import {
  initialStickerState,
  stickerReducer,
  type PlacedSticker,
  type StickerAction,
  type StickerState,
} from "./sticker-state";

const mk = (uid: string, over: Partial<PlacedSticker> = {}): PlacedSticker => ({
  uid,
  src: `/s/${uid}.svg`,
  name: uid,
  ratio: 1,
  x: 100,
  y: 100,
  size: 120,
  rot: 0,
  flip: false,
  ...over,
});
const run = (
  actions: StickerAction[],
  from: StickerState = initialStickerState,
) => actions.reduce(stickerReducer, from);

describe("stickerReducer", () => {
  it("menambah stiker, memilihnya, dan mencatat riwayat", () => {
    const s = run([{ type: "add", item: mk("a") }]);
    expect(s.items.map((i) => i.uid)).toEqual(["a"]);
    expect(s.selected).toBe("a");
    expect(s.past).toHaveLength(1);
  });

  it("menolak stiker di atas batas", () => {
    const full = run(
      Array.from(
        { length: MAX_STICKERS + 5 },
        (_, i) => ({ type: "add", item: mk(`s${i}`) }) as const,
      ),
    );
    expect(full.items).toHaveLength(MAX_STICKERS);
  });

  it("patch tidak menambah riwayat; snapshot menambah sekali per gestur", () => {
    const s = run([
      { type: "add", item: mk("a") },
      { type: "snapshot" },
      { type: "patch", uid: "a", patch: { x: 10 } },
      { type: "patch", uid: "a", patch: { x: 20 } },
    ]);
    expect(s.items[0].x).toBe(20);
    expect(s.past).toHaveLength(2);
    const undone = run([{ type: "undo" }], s);
    expect(undone.items[0].x).toBe(100);
  });

  it("undo dan redo saling membalik, dan aksi baru mengosongkan redo", () => {
    let s = run([
      { type: "add", item: mk("a") },
      { type: "add", item: mk("b") },
    ]);
    s = run([{ type: "undo" }], s);
    expect(s.items.map((i) => i.uid)).toEqual(["a"]);
    expect(s.future).toHaveLength(1);
    s = run([{ type: "redo" }], s);
    expect(s.items.map((i) => i.uid)).toEqual(["a", "b"]);
    s = run([{ type: "undo" }, { type: "add", item: mk("c") }], s);
    expect(s.future).toHaveLength(0);
    expect(
      run(
        [
          { type: "undo" },
          { type: "undo" },
          { type: "undo" },
          { type: "undo" },
        ],
        initialStickerState,
      ).items,
    ).toEqual([]);
  });

  it("hapus, cermin, dan urutan lapisan", () => {
    let s = run([
      { type: "add", item: mk("a") },
      { type: "add", item: mk("b") },
      { type: "add", item: mk("c") },
    ]);
    s = run([{ type: "flip", uid: "b" }], s);
    expect(s.items.find((i) => i.uid === "b")?.flip).toBe(true);
    s = run([{ type: "order", uid: "a", dir: 1 }], s);
    expect(s.items.map((i) => i.uid)).toEqual(["b", "a", "c"]);
    expect(
      run([{ type: "order", uid: "c", dir: 1 }], s).items.map((i) => i.uid),
    ).toEqual(["b", "a", "c"]);
    s = run(
      [
        { type: "select", uid: "a" },
        { type: "remove", uid: "a" },
      ],
      s,
    );
    expect(s.items.map((i) => i.uid)).toEqual(["b", "c"]);
    expect(s.selected).toBeNull();
  });

  it("undo melepas pilihan bila stikernya hilang", () => {
    const s = run([{ type: "add", item: mk("a") }, { type: "undo" }]);
    expect(s.selected).toBeNull();
  });
});
