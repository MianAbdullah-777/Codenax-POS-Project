import pg from "pg";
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

  console.log(`[seed] Connecting to PostgreSQL${isRemote ? " (Supabase)" : ""}...`);
  const pool = new pg.Pool({
    connectionString,
    ssl: isRemote ? { rejectUnauthorized: false } : undefined,
  });

  try {
    await pool.query("SELECT 1");
    console.log("[seed] Connected successfully");
  } catch (e) {
    console.error("[seed] Failed to connect:", (e as Error).message);
    process.exit(1);
  }

  const { rows } = await pool.query("SELECT COUNT(*)::int AS count FROM products");
  if (rows[0].count > 0) {
    console.log("[seed] Database already has products, skipping seed");
    await pool.end();
    return;
  }

  console.log("[seed] Seeding database...");

  const { seedDatabase } = await import("../src/lib/seed");
  await seedDatabase();

  console.log("[seed] Seed data inserted successfully");
  await pool.end();
}

main().catch((e) => {
  console.error("[seed] Error:", e);
  process.exit(1);
});
