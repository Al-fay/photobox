import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export class DbNotConfiguredError extends Error {
  constructor() {
    super("DATABASE_URL belum diatur");
    this.name = "DbNotConfiguredError";
  }
}

const g = globalThis as unknown as { __pbxSql?: ReturnType<typeof postgres> };

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new DbNotConfiguredError();
  g.__pbxSql ??= postgres(url, { max: 1, prepare: false, idle_timeout: 20 });
  return drizzle(g.__pbxSql, { schema });
}
