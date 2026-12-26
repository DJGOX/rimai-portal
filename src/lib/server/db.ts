import "server-only";
import { neon } from "@neondatabase/serverless";

let client: ReturnType<typeof neon> | null = null;

export function sql() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL missing");
    client = neon(url);
  }
  return client;
}

type Row = Record<string, unknown>;

/** Runs a parameterised query and turns timestamps into ISO strings. */
export async function q<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  const rows = (await sql().query(text, params)) as Row[];
  return rows.map((r) => {
    const out: Row = {};
    for (const [k, v] of Object.entries(r)) out[k] = v instanceof Date ? v.toISOString() : v;
    return out as T;
  });
}

export async function one<T = Row>(text: string, params: unknown[] = []): Promise<T | null> {
  return (await q<T>(text, params))[0] ?? null;
}

/** Runs several statements as one transaction: all of them, or none. */
export async function tx(statements: [text: string, params: unknown[]][]) {
  const db = sql();
  await db.transaction(statements.map(([text, params]) => db.query(text, params)));
}
