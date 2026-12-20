import { Camera, Heart, Sparkles, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PhotoTemplate } from "@/types/template";

type Props = {
  template: Pick<PhotoTemplate, "frames" | "layout" | "bg" | "accent" | "name">;
  className?: string;
};

/** Pratinjau template murni CSS (tanpa gambar), jadi ringan dan tajam. */
export function PhotostripPreview({ template, className }: Props) {
  const { frames, layout, bg, accent, name } = template;
  const isGrid = layout === "grid";
  return (
    <div
      role="img"
      aria-label={`Pratinjau template ${name}, ${frames} foto`}
      className={cn(
        "relative mx-auto rounded-lg border-2 p-3 shadow-pop",
        isGrid ? "aspect-square w-40" : "w-24",
        className,
      )}
      style={{ backgroundColor: bg, borderColor: accent }}
    >
      <div
        className={cn(
          "grid h-full gap-2",
          isGrid ? "grid-cols-2" : "grid-cols-1",
        )}
      >
        {Array.from({ length: frames }, (_, i) => (
          <div
            key={i}
            className={cn(
              "flex items-center justify-center rounded-md bg-white/70",
              isGrid ? "aspect-square" : "aspect-4/3",
            )}
            style={{ color: accent }}
          >
            <Camera aria-hidden className="size-5 opacity-70" />
          </div>
        ))}
      </div>
      <Star
        aria-hidden
        className="absolute -top-2 -right-2 size-5 fill-current"
        style={{ color: accent }}
      />
      <Heart
        aria-hidden
        className="absolute -bottom-2 -left-2 size-5 fill-current"
        style={{ color: accent }}
      />
      <Sparkles
        aria-hidden
        className="absolute top-1/2 -right-3 size-4"
        style={{ color: accent }}
      />
    </div>
  );
}
