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
if (process.env.VERCEL_ENV === "preview") {
  // Previews may share the production database: a branch must never change its tables.
  console.log("Preview build: skipping migrations.");
  process.exit(0);
}
const sql = neon(url);
const statements = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8")
  .split(/;\s*$/m)
  .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
  .filter(Boolean);

for (const s of statements) await sql.query(s);
console.log(`Applied ${statements.length} statements.`);

// Once a private Blob store is connected, move the files that are still public into it.
// Each row changes only after its private copy exists, so a failed run can simply run again.
const privateToken = process.env.PRIVATE_BLOB_READ_WRITE_TOKEN;
if (privateToken) {
  const { put, del } = await import("@vercel/blob");
  const files = await sql.query("select id, url from files where not private and url <> ''");
  for (const f of files) {
    const res = await fetch(f.url);
    if (!res.ok) {
      console.warn(`File ${f.id}: could not be read (${res.status}), left as it was.`);
      continue;
    }
    const pathname = decodeURIComponent(new URL(f.url).pathname.slice(1));
    const copy = await put(pathname, await res.blob(), { access: "private", token: privateToken, addRandomSuffix: true });
    await sql.query("update files set url = $2, private = true where id = $1", [f.id, copy.url]);
    await del(f.url, { token: process.env.BLOB_READ_WRITE_TOKEN });
  }
  console.log(`Files moved to private storage: ${files.length}.`);
}
