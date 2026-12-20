import { Camera, Download, LayoutTemplate, Timer } from "lucide-react";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";

const steps = [
  {
    icon: LayoutTemplate,
    title: "Pilih template",
    text: "Pilih bingkai photostrip favoritmu.",
  },
  {
    icon: Camera,
    title: "Izinkan kamera",
    text: "Kamera hanya aktif di browser-mu.",
  },
  { icon: Timer, title: "Pose!", text: "Hitung mundur, lalu jepret otomatis." },
  {
    icon: Download,
    title: "Unduh",
    text: "Simpan photostrip hasilnya sebagai gambar.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="cara-kerja"
      aria-labelledby="cara-kerja-judul"
      className="mx-auto max-w-5xl scroll-mt-24 px-5 py-12"
    >
      <h2 id="cara-kerja-judul" className="mb-6 text-3xl font-bold">
        Cara kerja
      </h2>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title}>
            <Card className="h-full">
              <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-sticker-sun font-display text-sticker-foreground text-lg font-bold">
                {i + 1}
              </span>
              <Icon aria-hidden className="mb-2 size-6 text-primary" />
              <CardTitle>{title}</CardTitle>
              <CardDescription>{text}</CardDescription>
            </Card>
          </li>
        ))}
      </ol>
    </section>
  );
}
