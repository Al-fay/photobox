import type { Metadata } from "next";
import { TemplateGallery } from "@/components/templates/template-gallery";
import { listTemplates } from "@/services/templates";

export const metadata: Metadata = {
  title: "Template",
  description:
    "Pilih template photostrip gratis atau lihat template yang akan datang.",
};

export default function TemplatesPage() {
  // Data awal dirender di server; perubahan filter mengambil dari /api/templates.
  const initialItems = listTemplates();
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10">
      <h1 className="mb-2 text-4xl font-bold">Pilih template</h1>
      <p className="mb-6 text-muted-foreground">
        Pilih satu bingkai, lalu mulai berpose.
      </p>
      <TemplateGallery initialItems={initialItems} />
    </main>
  );
}
