import { getTemplate, templates } from "@/config/templates";
import type { PublicEntitlement } from "@/services/licenses";
import type {
  PhotoTemplate,
  PublicTemplate,
  TemplateAccess,
} from "@/types/template";

/** Apakah hak akses ini membuka template berbayar tersebut? */
export function entitlementGrants(
  e: PublicEntitlement | null | undefined,
  t: Pick<PhotoTemplate, "slug" | "access">,
): boolean {
  if (!e || !e.active || t.access !== "premium") return false;
  return e.templateSlugs === null || e.templateSlugs.includes(t.slug);
}

const toPublic = (
  t: PhotoTemplate,
  e?: PublicEntitlement | null,
): PublicTemplate => ({
  ...t,
  usable: t.access === "free" || entitlementGrants(e, t),
});

export function listTemplates(
  access?: TemplateAccess,
  entitlement?: PublicEntitlement | null,
): PublicTemplate[] {
  return templates
    .filter((t) => !access || t.access === access)
    .map((t) => toPublic(t, entitlement));
}

export type TemplateLookup =
  | { status: "ok"; template: PublicTemplate }
  | { status: "locked"; access: Exclude<TemplateAccess, "free"> }
  | { status: "not_found" };

/** Detail hanya dikembalikan untuk template yang boleh dipakai pengunjung ini. */
export function lookupTemplate(
  slug: string,
  entitlement?: PublicEntitlement | null,
): TemplateLookup {
  const t = getTemplate(slug);
  if (!t) return { status: "not_found" };
  if (t.access === "free" || entitlementGrants(entitlement, t))
    return { status: "ok", template: toPublic(t, entitlement) };
  return {
    status: "locked",
    access: t.access as Exclude<TemplateAccess, "free">,
  };
}
