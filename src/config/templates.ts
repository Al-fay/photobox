import type { PhotoTemplate } from "@/types/template";

export const FREE_TEMPLATE_COUNT = 3;

type TemplateSeed = Omit<PhotoTemplate, "access"> & { comingSoon?: boolean };

const seeds: TemplateSeed[] = [
  {
    slug: "bubblegum-strip",
    name: "Bubblegum Strip",
    description: "Photostrip klasik 4 foto berwarna permen karet.",
    frames: 4,
    layout: "strip",
    bg: "oklch(0.9 0.09 355)",
    accent: "oklch(0.62 0.22 350)",
  },
  {
    slug: "mint-duo",
    name: "Mint Duo",
    description: "Dua foto santai, cocok untuk berdua.",
    frames: 2,
    layout: "strip",
    bg: "oklch(0.92 0.08 165)",
    accent: "oklch(0.55 0.13 165)",
  },
  {
    slug: "sunny-grid",
    name: "Sunny Grid",
    description: "Kolase 4 foto ceria dalam grid 2×2.",
    frames: 4,
    layout: "grid",
    bg: "oklch(0.94 0.1 95)",
    accent: "oklch(0.7 0.16 70)",
  },
  {
    slug: "sky-triple",
    name: "Sky Triple",
    description: "Tiga foto bernuansa langit cerah.",
    frames: 3,
    layout: "strip",
    bg: "oklch(0.9 0.07 230)",
    accent: "oklch(0.55 0.15 245)",
  },
  {
    slug: "starry-night",
    name: "Starry Night",
    description: "Strip malam penuh bintang.",
    frames: 4,
    layout: "strip",
    bg: "oklch(0.3 0.08 285)",
    accent: "oklch(0.85 0.14 95)",
  },
  {
    slug: "confetti-party",
    name: "Confetti Party",
    description: "Grid pesta dengan konfeti warna-warni.",
    frames: 4,
    layout: "grid",
    bg: "oklch(0.95 0.05 20)",
    accent: "oklch(0.65 0.2 25)",
    comingSoon: true,
  },
];

export const templates: PhotoTemplate[] = seeds.map(
  ({ comingSoon, ...t }, i) => ({
    ...t,
    access: comingSoon ? "soon" : i < FREE_TEMPLATE_COUNT ? "free" : "premium",
  }),
);

export const freeTemplates = templates.filter((t) => t.access === "free");
export const lockedTemplates = templates.filter((t) => t.access !== "free");

export function getTemplate(slug: string) {
  return templates.find((t) => t.slug === slug);
}
