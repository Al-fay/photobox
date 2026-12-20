import Link from "next/link";
import { TemplateGrid } from "@/components/templates/template-grid";
import { Button } from "@/components/ui/button";
import { freeTemplates, lockedTemplates } from "@/config/templates";

export function TemplateShowcase() {
  return (
    <section
      aria-labelledby="template-judul"
      className="mx-auto max-w-5xl px-5 py-12"
    >
      <h2 id="template-judul" className="mb-2 text-3xl font-bold">
        Template gratis
      </h2>
      <p className="mb-6 text-muted-foreground">
        Langsung pakai, tanpa daftar.
      </p>
      <TemplateGrid items={freeTemplates} />
      <div className="mt-8 flex flex-col items-center gap-3 text-center">
        <p className="text-muted-foreground">
          Masih ada {lockedTemplates.length} template lain yang segera menyusul.
        </p>
        <Button asChild variant="outline">
          <Link href="/templates">Lihat semua template</Link>
        </Button>
      </div>
    </section>
  );
}
