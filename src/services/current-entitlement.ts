import { cookies } from "next/headers";
import { DbNotConfiguredError, getDb } from "@/db";
import { ENT_COOKIE } from "@/lib/license/cookie";
import { getEntitlement, type PublicEntitlement } from "@/services/licenses";

/** Hak akses pengunjung saat ini (dari cookie). null bila tidak ada, tidak valid, atau database belum diatur. */
export async function getCurrentEntitlement(): Promise<PublicEntitlement | null> {
  // cookies() adalah API dinamis Next: panggil di luar try/catch.
  const token = (await cookies()).get(ENT_COOKIE)?.value;
  if (!token) return null;
  try {
    return await getEntitlement(getDb(), token);
  } catch (err) {
    if (!(err instanceof DbNotConfiguredError))
      console.error(
        "[entitlement]",
        err instanceof Error ? err.message : "error",
      );
    return null;
  }
}
