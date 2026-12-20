import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t-2 border-border py-8 text-center text-sm text-muted-foreground">
      <p>
        © {siteConfig.name}. Foto diproses di perangkatmu dan tidak diunggah ke
        server.
      </p>
    </footer>
  );
}
