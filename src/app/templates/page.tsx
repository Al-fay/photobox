import type { Metadata } from "next";
import { Suspense } from "react";
import { RedeemPanel } from "@/components/license/redeem-panel";
import { TemplateGallery } from "@/components/templates/template-gallery";
import { getCurrentEntitlement } from "@/services/current-entitlement";
import { listTemplates } from "@/services/templates";

export const metadata: Metadata = {
  title: "Template",
  description:
    "Pilih template photostrip gratis atau lihat template yang akan datang.",
};

export default function TemplatesPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10">
      <h1 className="mb-2 text-4xl font-bold">Pilih template</h1>
      <p className="mb-6 text-muted-foreground">
        Pilih satu bingkai, lalu mulai berpose.
      </p>
      <Suspense
        fallback={
          <div
            aria-hidden
            className="h-80 rounded-xl border-2 border-border bg-muted motion-safe:animate-pulse"
          />
        }
      >
        <TemplatesContent />
      </Suspense>
    </main>
  );
}

// Membaca cookie hak akses, jadi dirender saat permintaan (di dalam Suspense).
async function TemplatesContent() {
  const entitlement = await getCurrentEntitlement();
  const initialItems = listTemplates(undefined, entitlement);
  const unlocked = initialItems
    .filter((t) => t.access === "premium" && t.usable)
    .map((t) => t.slug);
  return (
    <>
      <RedeemPanel entitlement={entitlement} />
      <h2 className="sr-only">Daftar template</h2>
      <TemplateGallery initialItems={initialItems} unlocked={unlocked} />
    </>
  );
}
