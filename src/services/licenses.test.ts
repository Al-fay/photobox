import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { formatCode, hashCode, normalizeCode } from "@/lib/license/code";
import {
  createCodes,
  getEntitlement,
  redeemCode,
  revokeCode,
  type Db,
} from "./licenses";

const DAY = 86_400_000;
let db: Db;

beforeAll(async () => {
  const pg = drizzle(new PGlite(), { schema });
  await migrate(pg, { migrationsFolder: "drizzle" }); // menguji migrasi SQL yang sebenarnya
  db = pg;
});

beforeEach(async () => {
  await db.execute(sql`truncate entitlements, license_codes, products cascade`);
  await db.insert(schema.products).values([
    {
      id: "paket",
      type: "template_pack",
      name: "Paket",
      templateSlugs: null,
      durationDays: null,
    },
    {
      id: "tiket-7",
      type: "pass",
      name: "Tiket 7 Hari",
      templateSlugs: null,
      durationDays: 7,
    },
    {
      id: "acara",
      type: "event_license",
      name: "Lisensi Acara",
      templateSlugs: null,
      durationDays: null,
    },
  ]);
});

describe("normalizeCode", () => {
  it("merapikan huruf kecil, spasi, tanda hubung, dan karakter mirip", () => {
    expect(normalizeCode("abcd-efgh jkmn-pqrs")).toBe("ABCDEFGHJKMNPQRS");
    expect(normalizeCode("0123-4567-89AB-CDEF")).toBe("0123456789ABCDEF");
    expect(normalizeCode("oiLo-0000-0000-0000")).toBe("0110000000000000");
  });
  it("menolak panjang atau karakter yang salah", () => {
    expect(normalizeCode("ABC")).toBeNull();
    expect(normalizeCode("ABCD-EFGH-JKMN-PQRU")).toBeNull(); // U tidak dipakai
    expect(normalizeCode("")).toBeNull();
  });
});

describe("createCodes", () => {
  it("menyimpan hash dan akhiran saja, bukan kode asli", async () => {
    const [code] = await createCodes(db, { productId: "paket", note: "uji" });
    const [row] = await db.select().from(schema.licenseCodes);
    expect(code).toMatch(/^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/);
    expect(row.codeHash).toBe(hashCode(normalizeCode(code)!));
    expect(row.codeHint).toBe(code.replaceAll("-", "").slice(-4));
    expect(JSON.stringify(row)).not.toContain(code.replaceAll("-", ""));
  });
  it("menolak produk tidak dikenal dan rentang tanggal terbalik", async () => {
    await expect(createCodes(db, { productId: "tidak-ada" })).rejects.toThrow(
      /tidak ada/,
    );
    await expect(
      createCodes(db, {
        productId: "acara",
        validFrom: new Date(2030, 1, 2),
        validUntil: new Date(2030, 1, 1),
      }),
    ).rejects.toThrow();
  });
  it("membuat banyak kode yang unik", async () => {
    const codes = await createCodes(db, { productId: "paket", count: 20 });
    expect(new Set(codes).size).toBe(20);
  });
});

describe("redeemCode", () => {
  it("menukar kode, lalu kode sekali-pakai habis untuk perangkat lain", async () => {
    const [code] = await createCodes(db, { productId: "paket" });
    const a = await redeemCode(db, code);
    expect(a.status).toBe("ok");
    if (a.status !== "ok") return;
    expect(a.token).toBeTruthy();
    expect(a.entitlement).toMatchObject({
      productId: "paket",
      expiresAt: null,
      active: true,
    });
    expect((await redeemCode(db, code)).status).toBe("exhausted");
  });

  it("perangkat yang sama menukar ulang tanpa menghabiskan kuota", async () => {
    const [code] = await createCodes(db, { productId: "paket" });
    const a = await redeemCode(db, code);
    if (a.status !== "ok") throw new Error("harus ok");
    const again = await redeemCode(db, code.toLowerCase(), a.token);
    expect(again).toMatchObject({ status: "ok", reused: true, token: null });
    const [row] = await db.select().from(schema.licenseCodes);
    expect(row.redeemedCount).toBe(1);
  });

  it("token milik kode lain tidak ikut menghemat kuota", async () => {
    const [c1, c2] = await createCodes(db, { productId: "paket", count: 2 });
    const a = await redeemCode(db, c1);
    if (a.status !== "ok") throw new Error("harus ok");
    const b = await redeemCode(db, c2, a.token);
    expect(b).toMatchObject({ status: "ok", reused: false });
  });

  it("menghormati maxRedemptions (lisensi acara untuk 3 perangkat)", async () => {
    const [code] = await createCodes(db, {
      productId: "acara",
      maxRedemptions: 3,
    });
    const results = [];
    for (let i = 0; i < 4; i++)
      results.push((await redeemCode(db, code)).status);
    expect(results).toEqual(["ok", "ok", "ok", "exhausted"]);
  });

  it("menolak kode tidak dikenal, dicabut, kedaluwarsa, dan produk nonaktif", async () => {
    expect((await redeemCode(db, "ABCD-EFGH-JKMN-PQRS")).status).toBe(
      "invalid",
    );
    expect((await redeemCode(db, "salah")).status).toBe("invalid");

    const [c1] = await createCodes(db, { productId: "paket" });
    const [row] = await db
      .select()
      .from(schema.licenseCodes)
      .where(eq(schema.licenseCodes.codeHash, hashCode(normalizeCode(c1)!)));
    await revokeCode(db, row.id);
    expect((await redeemCode(db, c1)).status).toBe("revoked");

    const [c2] = await createCodes(db, {
      productId: "acara",
      validFrom: new Date(Date.now() - 2 * DAY),
      validUntil: new Date(Date.now() - DAY),
    });
    expect((await redeemCode(db, c2)).status).toBe("expired");

    const [c3] = await createCodes(db, { productId: "paket" });
    await db
      .update(schema.products)
      .set({ active: false })
      .where(eq(schema.products.id, "paket"));
    expect((await redeemCode(db, c3)).status).toBe("inactive");
  });

  it("tiket 7 hari berakhir 7 hari setelah ditukar", async () => {
    const [code] = await createCodes(db, { productId: "tiket-7" });
    const now = new Date("2027-03-01T10:00:00Z");
    const r = await redeemCode(db, code, null, now);
    if (r.status !== "ok") throw new Error("harus ok");
    expect(r.entitlement.expiresAt).toBe("2027-03-08T10:00:00.000Z");
  });

  it("lisensi acara: boleh ditukar sebelum acara, aktif hanya pada rentang acara", async () => {
    const validFrom = new Date("2027-01-10T01:00:00Z");
    const validUntil = new Date("2027-01-10T16:59:00Z");
    const [code] = await createCodes(db, {
      productId: "acara",
      validFrom,
      validUntil,
    });

    const early = await redeemCode(
      db,
      code,
      null,
      new Date("2027-01-09T12:00:00Z"),
    ); // H-1: persiapan kiosk
    if (early.status !== "ok") throw new Error("harus ok");
    expect(early.entitlement).toMatchObject({
      startsAt: validFrom.toISOString(),
      expiresAt: validUntil.toISOString(),
      active: false,
    });

    const during = await getEntitlement(
      db,
      early.token!,
      new Date("2027-01-10T05:00:00Z"),
    );
    expect(during?.active).toBe(true);
    const after = await getEntitlement(
      db,
      early.token!,
      new Date("2027-01-11T00:00:00Z"),
    );
    expect(after?.active).toBe(false);
  });

  it("masa berlaku mengikuti yang paling awal berakhir (durasi vs tanggal kode)", async () => {
    const now = new Date("2027-03-01T00:00:00Z");
    const [code] = await createCodes(db, {
      productId: "tiket-7",
      validUntil: new Date("2027-03-03T00:00:00Z"),
    });
    const r = await redeemCode(db, code, null, now);
    if (r.status !== "ok") throw new Error("harus ok");
    expect(r.entitlement.expiresAt).toBe("2027-03-03T00:00:00.000Z");
  });
});

describe("getEntitlement", () => {
  it("mengenali token yang sah dan menolak token asing atau kode yang dicabut", async () => {
    const [code] = await createCodes(db, { productId: "paket" });
    const r = await redeemCode(db, code);
    if (r.status !== "ok") throw new Error("harus ok");
    expect(await getEntitlement(db, r.token!)).toMatchObject({
      productId: "paket",
      active: true,
    });
    expect(await getEntitlement(db, "token-asing")).toBeNull();

    const [row] = await db.select().from(schema.licenseCodes);
    await revokeCode(db, row.id);
    expect(await getEntitlement(db, r.token!)).toBeNull();
  });
});

describe("formatCode", () => {
  it("mengelompokkan per 4 karakter", () =>
    expect(formatCode("ABCDEFGHJKMNPQRS")).toBe("ABCD-EFGH-JKMN-PQRS"));
});
