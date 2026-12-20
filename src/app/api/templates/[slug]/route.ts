import type { NextRequest } from "next/server";
import {
  fail,
  internalError,
  ok,
  PUBLIC_CACHE,
  validationFail,
} from "@/lib/api-response";
import { slugSchema } from "@/lib/validations/template";
import { lookupTemplate } from "@/services/templates";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/templates/[slug]">,
) {
  const { slug } = await ctx.params;
  try {
    const parsed = slugSchema.safeParse(slug);
    if (!parsed.success) return validationFail(parsed.error);

    const result = lookupTemplate(parsed.data);
    if (result.status === "not_found") {
      return fail(404, "NOT_FOUND", "Template tidak ditemukan.");
    }
    if (result.status === "locked") {
      return fail(403, "TEMPLATE_LOCKED", "Template ini belum bisa dipakai.", {
        access: result.access,
      });
    }
    return ok({ template: result.template }, PUBLIC_CACHE);
  } catch (err) {
    return internalError("templates:detail", err);
  }
}
