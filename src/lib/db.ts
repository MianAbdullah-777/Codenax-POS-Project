import pg from "pg";
import fs from "fs";
import path from "path";

pg.types.setTypeParser(1700, parseFloat); // NUMERIC → number

let pool: pg.Pool | null = null;
let _initialized = false;

function getPool(): pg.Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    const isRemote =
      connectionString?.includes("supabase.com") ||
      connectionString?.includes("pooler.supabase.com");

    pool = new pg.Pool({
      connectionString,
      ssl: isRemote ? { rejectUnauthorized: false } : undefined,
    });
  }
  return pool;
}

function toCamel(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())] = v;
  }
  return out;
}

export async function query<T = Record<string, unknown>>(
  sql: string,
  params?: unknown[],
): Promise<T[]> {
  const { rows } = await getPool().query(sql, params);
  return rows.map(toCamel) as T[];
}

export async function queryOne<T = Record<string, unknown>>(
  sql: string,
  params?: unknown[],
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function execute(
  sql: string,
  params?: unknown[],
): Promise<{ rowCount: number; rows: Record<string, unknown>[] }> {
  const result = await getPool().query(sql, params);
  return {
    rowCount: result.rowCount ?? 0,
    rows: (result.rows || []).map(toCamel),
  };
}

export async function getClient(): Promise<pg.PoolClient> {
  return getPool().connect();
}

export function toCamelRow(row: Record<string, unknown>): Record<string, unknown> {
  return toCamel(row);
}

export function toCamelRows(rows: Record<string, unknown>[]): Record<string, unknown>[] {
  return rows.map(toCamel);
}

async function runMigrations(): Promise<void> {
  const p = getPool();

  await p.query(`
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

  for (const file of files) {
    const { rows } = await p.query(
      "SELECT 1 FROM _migrations WHERE name = $1",
      [file],
    );
    if (rows.length > 0) continue;

    const sql = fs.readFileSync(path.join(migrationDir, file), "utf-8");
    await p.query(sql);
    await p.query("INSERT INTO _migrations (name) VALUES ($1)", [file]);
    console.log(`[db] Applied migration: ${file}`);
  }
}

async function seedIfEmpty(): Promise<void> {
  const { rows } = await getPool().query(
    "SELECT COUNT(*)::int AS count FROM products",
  );
  if (rows[0].count > 0) return;

  const { seedDatabase } = await import("./seed");
  await seedDatabase();
  console.log("[db] Seed data inserted");
}

export async function initDb(): Promise<void> {
  if (_initialized) return;
  await runMigrations();
  await seedIfEmpty();
  _initialized = true;
}

export async function testConnection(): Promise<boolean> {
  try {
    await getPool().query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}
