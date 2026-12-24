import "./scripts/env";
import postgres from "postgres";

async function testConnection() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL tidak ditemukan");
  }

  const sql = postgres(process.env.DATABASE_URL, {
    connect_timeout: 5,
  });

  try {
    const result = await sql`
      SELECT current_database(), current_user, version()
    `;

    console.log("Koneksi PostgreSQL berhasil!");
    console.log(result);
  } catch (error) {
    console.error("Koneksi PostgreSQL gagal:");
    console.error(error);
  } finally {
    await sql.end();
  }
}

testConnection();
