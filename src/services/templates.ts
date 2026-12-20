import { getTemplate, templates } from "@/config/templates";
import type { PhotoTemplate, TemplateAccess } from "@/types/template";

export type PublicTemplate = PhotoTemplate & { usable: boolean };

const toPublic = (t: PhotoTemplate): PublicTemplate => ({
  ...t,
  usable: t.access === "free",
});

export function listTemplates(access?: TemplateAccess): PublicTemplate[] {
  return templates.filter((t) => !access || t.access === access).map(toPublic);
}

export type TemplateLookup =
  | { status: "ok"; template: PublicTemplate }
  | { status: "locked"; access: Exclude<TemplateAccess, "free"> }
  | { status: "not_found" };

export function lookupTemplate(slug: string): TemplateLookup {
  const t = getTemplate(slug);
  if (!t) return { status: "not_found" };
  if (t.access !== "free") return { status: "locked", access: t.access };
  return { status: "ok", template: toPublic(t) };
}
