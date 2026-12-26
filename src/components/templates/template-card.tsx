import Link from "next/link";
import { Lock, Camera, Hourglass } from "lucide-react";
import { PhotostripPreview } from "@/components/photobox/photostrip-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import type { PhotoTemplate } from "@/types/template";

const badge = {
  free: { variant: "free", label: "Free" },
  premium: { variant: "premium", label: "Premium" },
  soon: { variant: "soon", label: "Coming Soon" },
} as const;

export function TemplateCard({
  template,
}: {
  template: PhotoTemplate & { usable?: boolean };
}) {
  const usable = template.usable ?? template.access === "free";
  const locked = !usable;
  const unlocked = usable && template.access === "premium";
  const { variant, label } = unlocked
    ? ({ variant: "free", label: "Terbuka" } as const)
    : badge[template.access];

  return (
    <Card className="flex w-full min-w-0 flex-col gap-4 transition-transform motion-safe:hover:-translate-y-1">
      <div className="flex justify-center py-3">
        <PhotostripPreview
          template={template}
          className={locked ? "opacity-80 saturate-75" : ""}
        />
      </div>
      <div className="flex flex-1 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>{template.name}</CardTitle>
          <Badge variant={variant}>{label}</Badge>
        </div>
        <CardDescription>{template.description}</CardDescription>
        <p className="text-sm font-semibold">{template.frames} foto</p>
      </div>
      {locked ? (
        <Button
          variant="outline"
          disabled
          aria-label={`${template.name} belum tersedia (${label})`}
        >
          {template.access === "soon" ? (
            <Hourglass aria-hidden />
          ) : (
            <Lock aria-hidden />
          )}
          {template.access === "soon" ? "Segera hadir" : "Terkunci"}
        </Button>
      ) : (
        <Button asChild>
          <Link href={`/studio/${template.slug}`}>
            <Camera aria-hidden /> Pilih template
          </Link>
        </Button>
      )}
    </Card>
  );
}
