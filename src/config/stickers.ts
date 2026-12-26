export interface StickerDef {
  id: string;
  name: string;
  src: string;
}

export interface StickerPack {
  id: string;
  name: string;
  stickers: StickerDef[];
}

export const MAX_STICKERS = 30;

export const STICKER_PACKS: StickerPack[] = [
  {
    id: "contoh",
    name: "Contoh",
    stickers: [
      { id: "heart", name: "Hati", src: "/stickers/contoh/heart.svg" },
      {
        id: "heart-pixel",
        name: "Hati piksel",
        src: "/stickers/contoh/heart-pixel.svg",
      },
      {
        id: "cloud-smile",
        name: "Awan senyum",
        src: "/stickers/contoh/cloud-smile.svg",
      },
      {
        id: "cloud-rainbow",
        name: "Awan pelangi",
        src: "/stickers/contoh/cloud-rainbow.svg",
      },
      {
        id: "rocket-purple",
        name: "Roket ungu",
        src: "/stickers/contoh/rocket-purple.svg",
      },
      {
        id: "rocket-cream",
        name: "Roket krem",
        src: "/stickers/contoh/rocket-cream.svg",
      },
      {
        id: "rocket-launch",
        name: "Roket meluncur",
        src: "/stickers/contoh/rocket-launch.svg",
      },
      { id: "burger", name: "Burger", src: "/stickers/contoh/burger.svg" },
      {
        id: "chocolate",
        name: "Cokelat",
        src: "/stickers/contoh/chocolate.svg",
      },
      {
        id: "ice-cream",
        name: "Es krim",
        src: "/stickers/contoh/ice-cream.svg",
      },
      { id: "lollipop", name: "Lolipop", src: "/stickers/contoh/lollipop.svg" },
      { id: "pudding", name: "Puding", src: "/stickers/contoh/pudding.svg" },
    ],
  },
];
