import "./env";
import postgres from "postgres";

const HINTS: Record<string, string> = {
  ENOTFOUND: "Host tidak ditemukan. Cek penulisan host di DATABASE_URL.",
  EAI_AGAIN: "DNS gagal. Cek koneksi internet.",
  ECONNREFUSED: "Koneksi ditolak. Database belum jalan, atau host/port salah.",
  ETIMEDOUT:
    "Waktu habis. Cek host/port. Untuk Supabase, pakai connection string Pooler (bukan koneksi langsung).",
  "28P01": "Username atau password salah.",
  "3D000": "Nama database tidak ada.",
  "28000":
    "Ditolak server. Bila penyedia mewajibkan SSL, tambahkan ?sslmode=require di akhir URL.",
};

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL kosong. Pastikan file bernama persis .env.local ada di folder project, berformat UTF-8 (simpan lewat VS Code, jangan lewat `echo >` PowerShell), dan isinya DATABASE_URL=postgres://...",
    );
  }
  let host: string;
  try {
    host = new URL(url).host;
  } catch {
    throw new Error(
      "Format DATABASE_URL tidak valid. Karakter khusus di password harus di-URL-encode (mis. @ jadi %40, # jadi %23).",
    );
  }
  console.log("Mencoba terhubung ke", host);
  const sql = postgres(url, { max: 1, connect_timeout: 10 });
  try {
    const [row] = await sql`select now() as now`;
    console.log("Terhubung. Waktu server:", row.now);
  } finally {
    await sql.end({ timeout: 2 });
  }
}

main()
  .catch((e: { code?: string; message?: string }) => {
    console.error("Gagal:", e.message ?? e);
    if (e.code && HINTS[e.code]) console.error("Petunjuk:", HINTS[e.code]);
    else if (e.code) console.error("Kode error:", e.code);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
