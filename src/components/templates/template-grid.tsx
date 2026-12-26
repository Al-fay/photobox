import { TemplateCard } from "./template-card";
import type { PhotoTemplate } from "@/types/template";

export function TemplateGrid({
  items,
}: {
  items: Array<PhotoTemplate & { usable?: boolean }>;
}) {
  return (
    <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((t) => (
        <li key={t.slug} className="flex min-w-0">
          <TemplateCard template={t} />
        </li>
      ))}
    </ul>
  );
}
