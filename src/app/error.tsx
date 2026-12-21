"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-5 py-12 text-center">
      <TriangleAlert aria-hidden className="size-12 text-destructive" />
      <h1 className="text-3xl font-bold">Ups, ada yang salah</h1>
      <p className="text-muted-foreground text-pretty">
        Halaman ini gagal dimuat. Coba muat ulang.
      </p>
      <Button onClick={reset}>
        <RefreshCw aria-hidden /> Coba lagi
      </Button>
    </main>
  );
}
