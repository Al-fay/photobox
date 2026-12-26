import { MAX_STICKERS } from "@/config/stickers";

export interface PlacedSticker {
  uid: string;
  src: string;
  name: string;
  ratio: number;
  x: number;
  y: number;
  size: number;
  rot: number;
  flip: boolean;
}

export interface StickerState {
  items: PlacedSticker[];
  selected: string | null;
  past: PlacedSticker[][];
  future: PlacedSticker[][];
}

export type StickerAction =
  | { type: "add"; item: PlacedSticker }
  /** Ubah tanpa menambah riwayat (dipakai saat menyeret). Panggil "snapshot" sekali di awal gestur. */
  | { type: "patch"; uid: string; patch: Partial<Omit<PlacedSticker, "uid">> }
  | { type: "snapshot" }
  | { type: "remove"; uid: string }
  | { type: "flip"; uid: string }
  | { type: "order"; uid: string; dir: 1 | -1 }
  | { type: "select"; uid: string | null }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "clear" };

export const initialStickerState: StickerState = {
  items: [],
  selected: null,
  past: [],
  future: [],
};

const HISTORY_LIMIT = 32;
const remember = (past: PlacedSticker[][], items: PlacedSticker[]) =>
  [...past, items].slice(-HISTORY_LIMIT);

export function stickerReducer(
  s: StickerState,
  a: StickerAction,
): StickerState {
  switch (a.type) {
    case "add":
      if (s.items.length >= MAX_STICKERS) return s;
      return {
        items: [...s.items, a.item],
        selected: a.item.uid,
        past: remember(s.past, s.items),
        future: [],
      };
    case "patch":
      return {
        ...s,
        items: s.items.map((i) => (i.uid === a.uid ? { ...i, ...a.patch } : i)),
      };
    case "snapshot":
      return { ...s, past: remember(s.past, s.items), future: [] };
    case "remove":
      if (!s.items.some((i) => i.uid === a.uid)) return s;
      return {
        items: s.items.filter((i) => i.uid !== a.uid),
        selected: s.selected === a.uid ? null : s.selected,
        past: remember(s.past, s.items),
        future: [],
      };
    case "flip":
      if (!s.items.some((i) => i.uid === a.uid)) return s;
      return {
        ...s,
        items: s.items.map((i) =>
          i.uid === a.uid ? { ...i, flip: !i.flip } : i,
        ),
        past: remember(s.past, s.items),
        future: [],
      };
    case "order": {
      const i = s.items.findIndex((x) => x.uid === a.uid);
      const j = i + a.dir;
      if (i < 0 || j < 0 || j >= s.items.length) return s;
      const items = [...s.items];
      [items[i], items[j]] = [items[j], items[i]];
      return { ...s, items, past: remember(s.past, s.items), future: [] };
    }
    case "select":
      return s.selected === a.uid ? s : { ...s, selected: a.uid };
    case "undo": {
      const prev = s.past.at(-1);
      if (!prev) return s;
      return {
        items: prev,
        selected: prev.some((i) => i.uid === s.selected) ? s.selected : null,
        past: s.past.slice(0, -1),
        future: [s.items, ...s.future].slice(0, HISTORY_LIMIT),
      };
    }
    case "redo": {
      const next = s.future[0];
      if (!next) return s;
      return {
        items: next,
        selected: next.some((i) => i.uid === s.selected) ? s.selected : null,
        past: remember(s.past, s.items),
        future: s.future.slice(1),
      };
    }
    case "clear":
      return initialStickerState;
  }
}
