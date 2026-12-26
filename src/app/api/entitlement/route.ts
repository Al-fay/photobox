import { ok } from "@/lib/api-response";
import { ENT_COOKIE } from "@/lib/license/cookie";
import { getCurrentEntitlement } from "@/services/current-entitlement";

export async function GET() {
  return ok({ entitlement: await getCurrentEntitlement() });
}

export async function DELETE() {
  const res = ok({ cleared: true });
  res.cookies.set({ name: ENT_COOKIE, value: "", path: "/", maxAge: 0 });
  return res;
}
