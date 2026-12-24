import "./env";
import { getDb } from "../src/db";
import { products } from "../src/db/schema";

const seed = [
  {
    id: "paket-premium",
    type: "template_pack",
    name: "Paket Template Premium",
    templateSlugs: null,
    durationDays: null,
  },
  {
    id: "tiket-7-hari",
    type: "pass",
    name: "Tiket 7 Hari",
    templateSlugs: null,
    durationDays: 7,
  },
  {
    id: "lisensi-acara",
    type: "event_license",
    name: "Lisensi Acara",
    templateSlugs: null,
    durationDays: null,
  },
] as const;

async function main() {
  const db = getDb();
  await db
    .insert(products)
    .values(seed.map((p) => ({ ...p })))
    .onConflictDoNothing();
  console.log(`Produk siap: ${seed.map((p) => p.id).join(", ")}`);
}

main()
  .catch((e) => {
    console.error("Gagal:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
