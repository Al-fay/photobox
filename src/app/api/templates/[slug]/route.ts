import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import {
  fail,
  internalError,
  ok,
  PUBLIC_CACHE,
  validationFail,
} from "@/lib/api-response";
import { ENT_COOKIE } from "@/lib/license/cookie";
import { slugSchema } from "@/lib/validations/template";
import { getCurrentEntitlement } from "@/services/current-entitlement";
import { lookupTemplate } from "@/services/templates";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/templates/[slug]">,
) {
  const { slug } = await ctx.params;
  const hasToken = (await cookies()).has(ENT_COOKIE);
  const entitlement = hasToken ? await getCurrentEntitlement() : null;
  try {
    const parsed = slugSchema.safeParse(slug);
    if (!parsed.success) return validationFail(parsed.error);

    const result = lookupTemplate(parsed.data, entitlement);
    if (result.status === "not_found") {
      return fail(404, "NOT_FOUND", "Template tidak ditemukan.");
    }
    if (result.status === "locked") {
      return fail(403, "TEMPLATE_LOCKED", "Template ini belum bisa dipakai.", {
        access: result.access,
      });
    }
    // Template gratis sama untuk semua orang (boleh di-cache publik); template berbayar bergantung pada hak akses.
    return ok(
      { template: result.template },
      result.template.access === "free" ? PUBLIC_CACHE : "private, no-store",
    );
  } catch (err) {
    return internalError("templates:detail", err);
  }
}
