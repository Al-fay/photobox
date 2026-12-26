import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "TEMPLATE_LOCKED"
  | "CODE_INVALID"
  | "CODE_USED"
  | "CODE_EXPIRED"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR";

/** Data publik yang statis: aman di-cache CDN/browser. */
export const PUBLIC_CACHE =
  "public, max-age=60, s-maxage=3600, stale-while-revalidate=86400";

/** Sukses: selalu `{ data }`. */
export function ok<T>(data: T, cache: string = "no-store") {
  return NextResponse.json({ data }, { headers: { "Cache-Control": cache } });
}

/** Gagal: selalu `{ error: { code, message, details? } }`. */
export function fail(
  status: number,
  code: ApiErrorCode,
  message: string,
  details?: unknown,
) {
  return NextResponse.json(
    { error: { code, message, ...(details === undefined ? {} : { details }) } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export function validationFail(error: ZodError) {
  return fail(
    400,
    "VALIDATION_ERROR",
    "Permintaan tidak valid.",
    error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
  );
}

/** Log hanya kode & pesan error, tidak ada data pengunjung atau foto. */
export function internalError(scope: string, err: unknown) {
  console.error(
    `[api:${scope}]`,
    err instanceof Error ? err.message : "unknown error",
  );
  return fail(500, "INTERNAL_ERROR", "Terjadi kesalahan pada server.");
}
