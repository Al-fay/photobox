import { and, eq, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "@/db/schema";
import {
  formatCode,
  generateCode,
  hashCode,
  hashToken,
  newToken,
  normalizeCode,
} from "@/lib/license/code";

const { products, licenseCodes, entitlements } = schema;

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface PublicEntitlement {
  productId: string;
  productName: string;
  type: schema.ProductType;
  templateSlugs: string[] | null;
  startsAt: string;
  expiresAt: string | null;
  active: boolean;
  phase: "upcoming" | "active" | "ended";
}

export type RedeemResult =
  | {
      status: "ok";
      token: string | null;
      reused: boolean;
      entitlement: PublicEntitlement;
    }
  | { status: "invalid" | "revoked" | "inactive" | "expired" | "exhausted" };

interface Row {
  e: typeof entitlements.$inferSelect;
  p: schema.Product;
}

function toPublic({ e, p }: Row, now: Date): PublicEntitlement {
  const phase =
    e.startsAt > now
      ? "upcoming"
      : e.expiresAt && e.expiresAt <= now
        ? "ended"
        : "active";

  return {
    productId: p.id,
    productName: p.name,
    type: p.type,
    templateSlugs: p.templateSlugs,
    startsAt: e.startsAt.toISOString(),
    expiresAt: e.expiresAt?.toISOString() ?? null,
    active: phase === "active",
    phase,
  };
}

export async function createCodes(
  db: Db,
  o: {
    productId: string;
    count?: number;
    maxRedemptions?: number;
    validFrom?: Date;
    validUntil?: Date;
    note?: string;
  },
): Promise<string[]> {
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, o.productId));
  if (!product)
    throw new Error(
      `Produk "${o.productId}" tidak ada. Jalankan pnpm db:seed.`,
    );
  if (o.validFrom && o.validUntil && o.validFrom >= o.validUntil)
    throw new Error("validFrom harus lebih awal dari validUntil");

  const codes: string[] = [];
  for (let i = 0; i < (o.count ?? 1); i++) {
    const raw = generateCode();
    await db.insert(licenseCodes).values({
      productId: o.productId,
      codeHash: hashCode(raw),
      codeHint: raw.slice(-4),
      maxRedemptions: o.maxRedemptions ?? 1,
      validFrom: o.validFrom,
      validUntil: o.validUntil,
      note: o.note,
    });
    codes.push(formatCode(raw));
  }
  return codes;
}

export async function redeemCode(
  db: Db,
  rawCode: string,
  existingToken?: string | null,
  now = new Date(),
): Promise<RedeemResult> {
  const normalized = normalizeCode(rawCode);
  if (!normalized) return { status: "invalid" };

  return db.transaction(async (tx) => {
    const [code] = await tx
      .select()
      .from(licenseCodes)
      .where(eq(licenseCodes.codeHash, hashCode(normalized)))
      .for("update");
    if (!code) return { status: "invalid" } as const;
    if (code.revokedAt) return { status: "revoked" } as const;

    const [product] = await tx
      .select()
      .from(products)
      .where(eq(products.id, code.productId));
    if (!product || !product.active) return { status: "inactive" } as const;
    if (code.validUntil && code.validUntil <= now)
      return { status: "expired" } as const;

    if (existingToken) {
      const [same] = await tx
        .select()
        .from(entitlements)
        .where(
          and(
            eq(entitlements.tokenHash, hashToken(existingToken)),
            eq(entitlements.codeId, code.id),
          ),
        );
      if (same && !same.revokedAt) {
        return {
          status: "ok",
          token: null,
          reused: true,
          entitlement: toPublic({ e: same, p: product }, now),
        } as const;
      }
    }

    if (code.redeemedCount >= code.maxRedemptions)
      return { status: "exhausted" } as const;

    const startsAt =
      code.validFrom && code.validFrom > now ? code.validFrom : now;
    const ends = [
      product.durationDays
        ? new Date(now.getTime() + product.durationDays * 86_400_000)
        : null,
      code.validUntil,
    ].filter((d): d is Date => d !== null);
    const expiresAt = ends.length
      ? new Date(Math.min(...ends.map((d) => d.getTime())))
      : null;

    const token = newToken();
    const [e] = await tx
      .insert(entitlements)
      .values({
        codeId: code.id,
        productId: product.id,
        tokenHash: hashToken(token),
        startsAt,
        expiresAt,
      })
      .returning();
    await tx
      .update(licenseCodes)
      .set({ redeemedCount: sql`${licenseCodes.redeemedCount} + 1` })
      .where(eq(licenseCodes.id, code.id));

    return {
      status: "ok",
      token,
      reused: false,
      entitlement: toPublic({ e, p: product }, now),
    } as const;
  });
}

export async function getEntitlement(
  db: Db,
  token: string,
  now = new Date(),
): Promise<PublicEntitlement | null> {
  const [row] = await db
    .select({ e: entitlements, p: products, revoked: licenseCodes.revokedAt })
    .from(entitlements)
    .innerJoin(products, eq(products.id, entitlements.productId))
    .innerJoin(licenseCodes, eq(licenseCodes.id, entitlements.codeId))
    .where(eq(entitlements.tokenHash, hashToken(token)));
  if (!row || row.e.revokedAt || row.revoked) return null;
  return toPublic({ e: row.e, p: row.p }, now);
}

export async function revokeCode(
  db: Db,
  id: string,
  now = new Date(),
): Promise<boolean> {
  const res = await db
    .update(licenseCodes)
    .set({ revokedAt: now })
    .where(eq(licenseCodes.id, id))
    .returning({ id: licenseCodes.id });
  return res.length > 0;
}
