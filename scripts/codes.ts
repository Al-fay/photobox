import "./env";
import { parseArgs } from "node:util";
import { desc, eq } from "drizzle-orm";
import { getDb } from "../src/db";
import { licenseCodes, products } from "../src/db/schema";
import { createCodes, revokeCode } from "../src/services/licenses";

const USAGE = `Pemakaian:
  pnpm codes:create --product <id> [--count 1] [--max 1] [--from <ISO>] [--until <ISO>] [--note "..."]
  pnpm codes:list
  pnpm codes:revoke <id-kode>

Contoh lisensi acara (3 perangkat, hanya aktif saat acara):
  pnpm codes:create --product lisensi-acara --max 3 --from 2027-01-10T08:00:00+07:00 --until 2027-01-10T23:59:00+07:00 --note "Pernikahan A"`;

const [cmd, ...rest] = process.argv.slice(2);

function date(v: string | undefined, name: string) {
  if (!v) return undefined;
  const d = new Date(v);
  if (Number.isNaN(d.getTime()))
    throw new Error(`--${name} bukan tanggal valid: ${v}`);
  return d;
}

async function main() {
  const db = getDb();
  if (cmd === "create") {
    const { values } = parseArgs({
      args: rest,
      options: {
        product: { type: "string" },
        count: { type: "string" },
        max: { type: "string" },
        from: { type: "string" },
        until: { type: "string" },
        note: { type: "string" },
      },
    });
    if (!values.product) throw new Error("--product wajib diisi");
    const codes = await createCodes(db, {
      productId: values.product,
      count: Number(values.count ?? 1),
      maxRedemptions: Number(values.max ?? 1),
      validFrom: date(values.from, "from"),
      validUntil: date(values.until, "until"),
      note: values.note,
    });
    console.log(
      "Simpan kode ini sekarang. Kode asli tidak disimpan dan tidak bisa ditampilkan lagi:\n",
    );
    codes.forEach((c) => console.log("  " + c));
  } else if (cmd === "list") {
    const rows = await db
      .select({ c: licenseCodes, p: products.name })
      .from(licenseCodes)
      .innerJoin(products, eq(products.id, licenseCodes.productId))
      .orderBy(desc(licenseCodes.createdAt));
    console.table(
      rows.map(({ c, p }) => ({
        id: c.id,
        akhiran: "…" + c.codeHint,
        produk: p,
        terpakai: `${c.redeemedCount}/${c.maxRedemptions}`,
        dari: c.validFrom?.toISOString() ?? "-",
        sampai: c.validUntil?.toISOString() ?? "-",
        dicabut: c.revokedAt ? "ya" : "",
        catatan: c.note ?? "",
      })),
    );
  } else if (cmd === "revoke") {
    if (!rest[0])
      throw new Error("id kode wajib diisi (lihat pnpm codes:list)");
    console.log(
      (await revokeCode(db, rest[0]))
        ? "Kode dicabut."
        : "Kode tidak ditemukan.",
    );
  } else {
    console.log(USAGE);
  }
}

main()
  .catch((e) => {
    console.error("Gagal:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
