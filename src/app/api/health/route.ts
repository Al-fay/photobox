import { connection } from "next/server";
import { internalError, ok } from "@/lib/api-response";

export async function GET() {
  await connection(); // selalu dihitung saat request, bukan dari hasil build
  try {
    return ok({ status: "ok", time: new Date().toISOString() });
  } catch (err) {
    return internalError("health", err);
  }
}
