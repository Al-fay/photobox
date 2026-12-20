import type { Metadata } from "next";
import { TemplateGrid } from "@/components/templates/template-grid";
import { freeTemplates, lockedTemplates } from "@/config/templates";

export const metadata: Metadata = {
  title: "Template",
  description:
    "Pilih template photostrip gratis atau lihat template yang akan datang.",
};

export default function TemplatesPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10">
      <h1 className="mb-2 text-4xl font-bold">Pilih template</h1>
      <p className="mb-8 text-muted-foreground">
        Pilih satu bingkai, lalu mulai berpose.
      </p>

      <section aria-labelledby="gratis" className="mb-12">
        <h2 id="gratis" className="mb-4 text-2xl font-semibold">
          Gratis
        </h2>
        <TemplateGrid items={freeTemplates} />
      </section>

      <section aria-labelledby="terkunci">
        <h2 id="terkunci" className="mb-4 text-2xl font-semibold">
          Terkunci
        </h2>
        <TemplateGrid items={lockedTemplates} />
      </section>
    </main>
  );
}
