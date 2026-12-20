import type { NextRequest } from "next/server";
import {
  internalError,
  ok,
  PUBLIC_CACHE,
  validationFail,
} from "@/lib/api-response";
import { listQuerySchema } from "@/lib/validations/template";
import { listTemplates } from "@/services/templates";

export function GET(request: NextRequest) {
  // Akses data request di luar try/catch agar sinyal internal Next tidak tertelan.
  const query = Object.fromEntries(request.nextUrl.searchParams);
  try {
    const parsed = listQuerySchema.safeParse(query);
    if (!parsed.success) return validationFail(parsed.error);

    const items = listTemplates(parsed.data.access);
    return ok({ items, total: items.length }, PUBLIC_CACHE);
  } catch (err) {
    return internalError("templates:list", err);
  }
}
