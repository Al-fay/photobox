import { createHash, randomBytes, randomInt } from "node:crypto";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const CODE_LENGTH = 16;

export function generateCode(): string {
  let s = "";
  for (let i = 0; i < CODE_LENGTH; i++)
    s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

export function formatCode(normalized: string): string {
  return normalized.match(/.{1,4}/g)!.join("-");
}

export function normalizeCode(input: string): string | null {
  const s = input
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
  return s.length === CODE_LENGTH && [...s].every((c) => ALPHABET.includes(c))
    ? s
    : null;
}

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
export const hashCode = (normalized: string) => sha256(normalized);
export const hashToken = (token: string) => sha256(token);
export const newToken = () => randomBytes(32).toString("base64url");
