import Link from "next/link";
import { Camera } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { siteConfig } from "@/config/site";

const linkClass =
  "inline-flex min-h-11 items-center rounded-full px-3 hover:bg-muted sm:px-4";

export function SiteHeader() {
  return (
    // Header transparan agar navbar tampak melayang; hanya pill-nya yang bisa diklik.
    <header className="pointer-events-none sticky top-0 z-40 px-3 pt-3 sm:px-5">
      <nav
        aria-label="Navigasi utama"
        className="pointer-events-auto mx-auto flex max-w-3xl items-center justify-between gap-2 rounded-full border-2 border-border bg-background/85 py-1.5 pr-2 pl-4 shadow-soft backdrop-blur-md"
      >
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2 font-display text-lg font-bold sm:text-xl"
        >
          <Camera aria-hidden className="size-6 text-primary" />
          {siteConfig.name}
        </Link>
        <ul className="flex items-center gap-1 text-sm font-semibold">
          <li>
            <Link href="/templates" className={linkClass}>
              Template
            </Link>
          </li>
          <li className="hidden sm:block">
            <Link href="/#cara-kerja" className={linkClass}>
              Cara kerja
            </Link>
          </li>
          <li>
            <ThemeToggle />
          </li>
        </ul>
      </nav>
    </header>
  );
}
