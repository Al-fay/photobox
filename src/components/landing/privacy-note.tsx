import { ShieldCheck } from "lucide-react";

export function PrivacyNote() {
  return (
    <section
      aria-labelledby="privasi-judul"
      className="mx-auto max-w-5xl px-5 py-12"
    >
      <div className="flex flex-col items-start gap-3 rounded-xl border-2 border-foreground/80 bg-sticker-mint p-6 text-sticker-foreground shadow-pop sm:flex-row sm:items-center">
        <ShieldCheck aria-hidden className="size-10 shrink-0" />
        <div>
          <h2 id="privasi-judul" className="text-2xl font-bold">
            Fotomu tetap milikmu
          </h2>
          <p className="text-pretty">
            Foto diproses langsung di browser dan tidak diunggah ke server kami.
            Tidak perlu login.
          </p>
        </div>
      </div>
    </section>
  );
}
