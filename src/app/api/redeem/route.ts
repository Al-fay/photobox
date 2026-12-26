import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { DbNotConfiguredError, getDb } from "@/db";
import { fail, internalError, ok, validationFail } from "@/lib/api-response";
import { ENT_COOKIE, entCookie } from "@/lib/license/cookie";
import { redeemSchema } from "@/lib/validations/license";
import { redeemCode } from "@/services/licenses";

export async function POST(request: NextRequest) {
  const token = (await cookies()).get(ENT_COOKIE)?.value;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "VALIDATION_ERROR", "Isi permintaan harus berupa JSON.");
  }

  try {
    const parsed = redeemSchema.safeParse(body);
    if (!parsed.success) return validationFail(parsed.error);

    const result = await redeemCode(getDb(), parsed.data.code, token);
    switch (result.status) {
      case "ok": {
        const res = ok({ entitlement: result.entitlement });
        if (result.token)
          res.cookies.set(
            entCookie(result.token, result.entitlement.expiresAt),
          );
        return res;
      }
      case "exhausted":
        return fail(
          409,
          "CODE_USED",
          "Kode ini sudah mencapai batas pemakaian.",
        );
      case "expired":
        return fail(410, "CODE_EXPIRED", "Kode ini sudah kedaluwarsa.");
      default: // invalid, revoked, inactive: sengaja tidak dibedakan
        return fail(404, "CODE_INVALID", "Kode tidak dikenal.");
    }
  } catch (err) {
    if (err instanceof DbNotConfiguredError)
      return fail(503, "SERVICE_UNAVAILABLE", "Fitur kode belum aktif.");
    return internalError("redeem", err);
  }
}
