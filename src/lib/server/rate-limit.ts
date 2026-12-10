import "server-only";
import { headers } from "next/headers";
import { one, q } from "./db";

/** The visitor's IP as Vercel reports it (Vercel sets these headers; clients cannot spoof them there). */
export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/**
 * Counts one hit for `key` in a fixed window and says whether it is still within `limit`.
 * Atomic in a single statement, so parallel requests cannot slip past the limit.
 */
export async function hit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const row = await one<{ hits: number }>(
    `insert into rate_limits (key, hits, reset_at) values ($1, 1, now() + make_interval(secs => $2))
     on conflict (key) do update set
       hits = case when rate_limits.reset_at < now() then 1 else rate_limits.hits + 1 end,
       reset_at = case when rate_limits.reset_at < now() then excluded.reset_at else rate_limits.reset_at end
     returning hits`,
    [key, windowSeconds],
  );
  return (row?.hits ?? 0) <= limit;
}

/** Whether `key` is already over `limit`, without counting a hit. */
export async function isBlocked(key: string, limit: number): Promise<boolean> {
  const row = await one<{ hits: number }>("select hits from rate_limits where key = $1 and reset_at > now()", [key]);
  return (row?.hits ?? 0) >= limit;
}

export async function pruneRateLimits() {
  await q("delete from rate_limits where reset_at < now() - interval '1 day'");
}
