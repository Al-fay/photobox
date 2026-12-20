import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotostripPreview } from "@/components/photobox/photostrip-preview";
import { Button } from "@/components/ui/button";
import { freeTemplates, getTemplate } from "@/config/templates";

export function generateStaticParams() {
  return freeTemplates.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata(
  props: PageProps<"/studio/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const t = getTemplate(slug);
  return { title: t ? `Studio — ${t.name}` : "Studio" };
}

// Sementara: kamera dibuat di Tahap 5. Halaman ini hanya memvalidasi template.
export default async function StudioPage(props: PageProps<"/studio/[slug]">) {
  const { slug } = await props.params;
  const template = getTemplate(slug);
  if (!template || template.access !== "free") notFound();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-6 px-5 py-12 text-center">
      <PhotostripPreview template={template} />
      <h1 className="text-3xl font-bold">{template.name}</h1>
      <p className="text-muted-foreground text-pretty">
        Studio kamera sedang disiapkan. Template ini sudah terpilih dan siap
        dipakai begitu kamera aktif.
      </p>
      <Button asChild variant="outline">
        <Link href="/templates">Ganti template</Link>
      </Button>
    </main>
  );
}
