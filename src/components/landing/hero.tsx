import Link from "next/link";
import { Camera } from "lucide-react";
import { PhotostripPreview } from "@/components/photobox/photostrip-preview";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { freeTemplates } from "@/config/templates";

const tilt = [
  "motion-safe:-rotate-6",
  "motion-safe:translate-y-4",
  "motion-safe:rotate-6",
];

export function Hero() {
  return (
    <section className="mx-auto grid max-w-5xl items-center gap-10 px-5 py-12 md:grid-cols-2 md:py-20">
      <div className="flex flex-col gap-5">
        <h1 className="text-5xl font-bold text-balance md:text-6xl">
          {siteConfig.tagline}
        </h1>
        <p className="text-lg text-muted-foreground text-pretty">
          {siteConfig.description}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/templates">
              <Camera aria-hidden /> Mulai Photobox
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link href="/#cara-kerja">Lihat cara kerja</Link>
          </Button>
        </div>
      </div>
      <div className="flex items-center justify-center gap-4" aria-hidden>
        {freeTemplates.slice(0, 3).map((t, i) => (
          <PhotostripPreview
            key={t.slug}
            template={t}
            className={`${tilt[i]} w-20! transition-transform`}
          />
        ))}
      </div>
    </section>
  );
}
