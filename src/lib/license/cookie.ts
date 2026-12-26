export const ENT_COOKIE = "pbx_ent";

export function entCookie(token: string, expiresAt: string | null) {
  return {
    name: ENT_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt
      ? new Date(expiresAt)
      : new Date(Date.now() + 365 * 86_400_000),
  };
}
