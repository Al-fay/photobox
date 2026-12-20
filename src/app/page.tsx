import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { PrivacyNote } from "@/components/landing/privacy-note";
import { TemplateShowcase } from "@/components/landing/template-showcase";

export default function Home() {
  return (
    <main className="flex-1">
      <Hero />
      <TemplateShowcase />
      <HowItWorks />
      <PrivacyNote />
    </main>
  );
}
