"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, SearchX, TriangleAlert } from "lucide-react";
import { TemplateGrid } from "@/components/templates/template-grid";
import { Button } from "@/components/ui/button";
import { ApiClientError, fetchTemplates } from "@/lib/api-client";
import type { PublicTemplate } from "@/types/template";

const FILTERS = [
  { id: "all", label: "Semua" },
  { id: "free", label: "Gratis" },
  { id: "premium", label: "Premium" },
  { id: "soon", label: "Segera hadir" },
] as const;

type Filter = (typeof FILTERS)[number]["id"];
type Status = "ready" | "loading" | "error";

export function TemplateGallery({
  initialItems,
  unlocked = [],
}: {
  initialItems: PublicTemplate[];
  unlocked?: string[];
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [items, setItems] = useState(initialItems);
  const [status, setStatus] = useState<Status>("ready");
  const [errorMessage, setErrorMessage] = useState("");
  const controller = useRef<AbortController | null>(null);

  const load = useCallback(async (next: Filter) => {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    setFilter(next);
    setStatus("loading");
    try {
      const data = await fetchTemplates(
        next === "all" ? undefined : next,
        ctrl.signal,
      );
      setItems(data);
      setStatus("ready");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : "Terjadi kesalahan tak terduga.",
      );
      setStatus("error");
    }
  }, []);

  useEffect(() => () => controller.current?.abort(), []);

  return (
    <div className="flex flex-col gap-6">
      <div
        role="group"
        aria-label="Filter template"
        className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1"
      >
        {FILTERS.map((f) => (
          <Button
            key={f.id}
            size="sm"
            variant={filter === f.id ? "default" : "outline"}
            aria-pressed={filter === f.id}
            onClick={() => load(f.id)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      <div aria-live="polite" aria-busy={status === "loading"}>
        {status === "loading" && <GallerySkeleton />}

        {status === "error" && (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-xl border-2 border-border bg-card p-8 text-center"
          >
            <TriangleAlert aria-hidden className="size-10 text-destructive" />
            <p className="font-semibold">Template belum bisa dimuat</p>
            <p className="text-sm text-muted-foreground text-pretty">
              {errorMessage}
            </p>
            <Button variant="outline" onClick={() => load(filter)}>
              <RefreshCw aria-hidden /> Coba lagi
            </Button>
          </div>
        )}

        {status === "ready" && items.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border p-10 text-center">
            <SearchX aria-hidden className="size-10 text-muted-foreground" />
            <p className="font-semibold">Belum ada template di kategori ini</p>
            <p className="text-sm text-muted-foreground">
              Coba kategori lain, ya.
            </p>
          </div>
        )}

        {status === "ready" && items.length > 0 && (
          <TemplateGrid
            items={items.map((t) =>
              unlocked.includes(t.slug) ? { ...t, usable: true } : t,
            )}
          />
        )}
      </div>
    </div>
  );
}

function GallerySkeleton() {
  return (
    <ul
      aria-hidden
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 3 }, (_, i) => (
        <li
          key={i}
          className="h-80 rounded-xl border-2 border-border bg-muted motion-safe:animate-pulse"
        />
      ))}
    </ul>
  );
}
