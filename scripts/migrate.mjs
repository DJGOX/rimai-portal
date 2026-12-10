// Applies db/schema.sql to the database in DATABASE_URL.
// Runs before every build (see package.json), so a new deploy always has the tables.
// Usage: npm run db:migrate   (reads .env.local if present)
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  // Demo mode (no database): nothing to migrate.
  console.log("DATABASE_URL is not set: skipping migrations (demo mode).");
  process.exit(0);
}
const sql = neon(url);
const statements = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8")
  .split(/;\s*$/m)
  .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
  .filter(Boolean);

for (const s of statements) await sql.query(s);
console.log(`Applied ${statements.length} statements.`);
