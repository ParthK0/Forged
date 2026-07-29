import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzlePgLite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import * as schema from "./schema";
import path from "path";
import fs from "fs";

function getDbInstance() {
  const connectionString = process.env.DATABASE_URL;

  if (connectionString && connectionString.trim() !== "") {
    const sql = neon(connectionString);
    return drizzleNeon(sql, { schema });
  }

  // Local embedded PostgreSQL fallback using PGlite
  const dbDir = path.join(process.cwd(), ".pglite");
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const client = new PGlite(dbDir);
  return drizzlePgLite({ client, schema });
}

// Global caching for Next.js hot module replacement
const globalForDb = globalThis as unknown as {
  db: ReturnType<typeof getDbInstance> | undefined;
};

export const db = globalForDb.db ?? getDbInstance();

if (process.env.NODE_NODE_ENV !== "production") {
  globalForDb.db = db;
}
