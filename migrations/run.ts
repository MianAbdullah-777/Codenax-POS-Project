import pg from "pg";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: path.join(process.cwd(), ".env.local") });
dotenv.config({ path: path.join(process.cwd(), ".env") });

pg.types.setTypeParser(1700, parseFloat);

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL is not set in .env.local or .env");
    process.exit(1);
  }

  const isRemote =
    connectionString.includes("supabase.com") ||
    connectionString.includes("pooler.supabase.com");

  console.log(`[migrate] Connecting to PostgreSQL${isRemote ? " (Supabase)" : ""}...`);
  const pool = new pg.Pool({
    connectionString,
    ssl: isRemote ? { rejectUnauthorized: false } : undefined,
  });

  try {
    await pool.query("SELECT 1");
    console.log("[migrate] Connected successfully");
  } catch (e) {
    console.error("[migrate] Failed to connect:", (e as Error).message);
    process.exit(1);
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const migrationDir = path.join(process.cwd(), "migrations");
  const files = fs.readdirSync(migrationDir)
    .filter((f: string) => f.endsWith(".sql"))
    .sort();

  let applied = 0;
  for (const file of files) {
    const { rows } = await pool.query("SELECT 1 FROM _migrations WHERE name = $1", [file]);
    if (rows.length > 0) {
      console.log(`[migrate] Already applied: ${file}`);
      continue;
    }

    console.log(`[migrate] Applying: ${file}`);
    const sql = fs.readFileSync(path.join(migrationDir, file), "utf-8");
    await pool.query(sql);
    await pool.query("INSERT INTO _migrations (name) VALUES ($1)", [file]);
    applied++;
  }

  if (applied === 0) {
    console.log("[migrate] All migrations already applied");
  } else {
    console.log(`[migrate] Applied ${applied} migration(s)`);
  }

  await pool.end();
}

main().catch((e) => {
  console.error("[migrate] Error:", e);
  process.exit(1);
});
