import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Lock } from "lucide-react";

import { CameraStudio } from "@/components/camera/camera-studio";
import { Button } from "@/components/ui/button";
import { freeTemplates } from "@/config/templates";
import { lookupTemplate } from "@/services/templates";

export function generateStaticParams() {
  return freeTemplates.map((t) => ({
    slug: t.slug,
  }));
}

export async function generateMetadata(
  props: PageProps<"/studio/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const result = lookupTemplate(slug);

  return {
    title:
      result.status === "ok" ? `Studio — ${result.template.name}` : "Studio",
  };
}

export default function StudioPage(props: PageProps<"/studio/[slug]">) {
  return (
    <Suspense fallback={<StudioLoading />}>
      <StudioContent props={props} />
    </Suspense>
  );
}

async function StudioContent({
  props,
}: {
  props: PageProps<"/studio/[slug]">;
}) {
  const { slug } = await props.params;
  const result = lookupTemplate(slug);

  if (result.status === "not_found") {
    notFound();
  }

  if (result.status === "locked") {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-5 py-12 text-center">
        <Lock aria-hidden className="size-12 text-muted-foreground" />

        <h1 className="text-3xl font-bold">Template belum bisa dipakai</h1>

        <p className="text-muted-foreground text-pretty">
          {result.access === "soon"
            ? "Template ini akan segera hadir."
            : "Template ini masih terkunci."}{" "}
          Coba pakai salah satu template gratis dulu, ya.
        </p>

        <Button asChild>
          <Link href="/templates">Lihat template gratis</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-5 py-6">
      <CameraStudio template={result.template} />
    </main>
  );
}

function StudioLoading() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 items-center justify-center px-5 py-12">
      <p className="text-muted-foreground">Menyiapkan studio...</p>
    </main>
  );
}
