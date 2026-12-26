"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { KeyRound, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PublicEntitlement } from "@/services/licenses";

const MESSAGES: Record<string, string> = {
  CODE_INVALID: "Kode tidak dikenal. Periksa lagi penulisannya.",
  CODE_USED: "Kode ini sudah mencapai batas pemakaian.",
  CODE_EXPIRED: "Kode ini sudah kedaluwarsa.",
  SERVICE_UNAVAILABLE: "Fitur kode belum aktif. Coba lagi nanti.",
  VALIDATION_ERROR: "Masukkan kode yang valid.",
};

// Zona waktu tetap agar tampilan di server dan browser sama.
const fmt = (iso: string) =>
  `${new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(iso))} WIB`;

function statusText(e: PublicEntitlement) {
  if (e.phase === "upcoming") return `Aktif mulai ${fmt(e.startsAt)}.`;
  if (e.phase === "ended")
    return `Masa berlaku berakhir pada ${fmt(e.expiresAt!)}.`;
  return e.expiresAt
    ? `Aktif sampai ${fmt(e.expiresAt)}.`
    : "Aktif tanpa batas waktu.";
}

export function RedeemPanel({
  entitlement,
}: {
  entitlement: PublicEntitlement | null;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (res.ok) {
        setCode("");
        router.refresh();
        return;
      }
      const body = (await res.json().catch(() => null)) as {
        error?: { code?: string };
      } | null;
      setError(
        res.status === 429
          ? "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi."
          : (MESSAGES[body?.error?.code ?? ""] ??
              "Kode belum bisa dipakai. Coba lagi."),
      );
    } catch {
      setError("Tidak bisa terhubung. Periksa koneksi internetmu.");
    } finally {
      setBusy(false);
    }
  }

  async function release() {
    setBusy(true);
    try {
      await fetch("/api/entitlement", { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const showForm = !entitlement || entitlement.phase === "ended";

  return (
    <section
      id="kode"
      aria-labelledby="kode-judul"
      className="mb-6 scroll-mt-24 rounded-xl border-2 border-border bg-card p-5 shadow-soft"
    >
      <h2
        id="kode-judul"
        className="flex items-center gap-2 text-xl font-semibold"
      >
        <KeyRound aria-hidden className="size-5 text-primary" />
        {entitlement ? entitlement.productName : "Punya kode?"}
      </h2>

      {entitlement && (
        <div className="mt-2 flex flex-col gap-3">
          <p role="status">{statusText(entitlement)}</p>
          <Button
            variant="outline"
            size="sm"
            className="w-fit"
            disabled={busy}
            onClick={() => void release()}
          >
            <LogOut aria-hidden /> Lepas kode dari perangkat ini
          </Button>
          <p className="text-xs text-muted-foreground">
            Memasukkan kode lagi setelah dilepas akan memakai satu kuota kode.
            Kode sekali-pakai tidak bisa dipakai lagi.
          </p>
        </div>
      )}

      {showForm && (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-3" noValidate>
          <label htmlFor="kode-input" className="text-sm text-muted-foreground">
            {entitlement
              ? "Masukkan kode baru"
              : "Masukkan kode untuk membuka template premium atau fitur acara."}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="kode-input"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="ABCD-EFGH-JKMN-PQRS"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="go"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "kode-error" : undefined}
              className="min-h-11 min-w-0 flex-1 rounded-full border-2 border-border bg-background px-4 font-mono tracking-wide"
            />
            <Button type="submit" disabled={busy || !code.trim()}>
              {busy ? "Memeriksa…" : "Pakai kode"}
            </Button>
          </div>
          {error && (
            <p
              id="kode-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
