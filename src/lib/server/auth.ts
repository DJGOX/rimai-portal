import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import type { Session } from "../types";
import { one, q } from "./db";
import { clientIp, hit, isBlocked, pruneRateLimits } from "./rate-limit";

const COOKIE = "rimai_session";
const SESSION_DAYS = 60;
const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;
// Across all codes: at most 10 wrong codes per email per hour, so asking for new codes
// does not reset the guessing budget (10 guesses/hour against 1,000,000 combinations).
const MAX_FAILS_PER_HOUR = 10;

const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const norm = (email: string) => email.trim().toLowerCase();

function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map(norm)
    .filter(Boolean);
}

/** Who is this email in the portal? Unknown emails get nothing. */
async function identify(email: string): Promise<{ role: "admin" | "client"; clientId: string | null; name: string } | null> {
  if (adminEmails().includes(email)) return { role: "admin", clientId: null, name: "Rimai Labs" };
  const c = await one<{ id: string; contact_name: string }>(
    "select id, contact_name from clients where lower(email) = $1",
    [email],
  );
  return c ? { role: "client", clientId: c.id, name: c.contact_name } : null;
}

function emailBody(code: string) {
  return {
    subject: `${code} · Rimai Labs`,
    text: `Tu código para entrar al portal de Rimai Labs es ${code}. Vence en ${CODE_MINUTES} minutos.\n\nYour Rimai Labs portal code is ${code}.\nSeu código do portal Rimai Labs é ${code}.`,
    html: `<div style="font-family:system-ui,sans-serif;color:#0B1220;max-width:420px;margin:auto;padding:24px">
        <p style="font-size:15px">Tu código para entrar al portal de <b>Rimai Labs</b>:</p>
        <p style="font-size:34px;letter-spacing:8px;font-weight:700;color:#0A9E86;margin:16px 0">${code}</p>
        <p style="font-size:13px;color:#5b6475">Vence en ${CODE_MINUTES} minutos. Si no lo pediste, ignora este correo.<br>Your code · Seu código</p></div>`,
  };
}

/**
 * Sends the sign-in code. Uses Resend when RESEND_API_KEY is set (needs a verified domain),
 * otherwise a Gmail account with an app password (SMTP_USER + SMTP_PASS).
 */
async function sendEmail(to: string, code: string) {
  const body = emailBody(code);
  const key = process.env.RESEND_API_KEY;
  if (key) {
    const from = process.env.EMAIL_FROM ?? "Rimai Labs <onboarding@resend.dev>";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, ...body }),
    });
    if (!res.ok) throw new Error(`email failed: ${res.status}`);
    return;
  }
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (user && pass) {
    const nodemailer = await import("nodemailer");
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST ?? "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT ?? 465),
      secure: true,
      auth: { user, pass: pass.replace(/\s+/g, "") },
    });
    await transport.sendMail({ from: process.env.EMAIL_FROM ?? `Rimai Labs <${user}>`, to, ...body });
    return;
  }
  // Local development without an email provider: the code shows in the terminal.
  console.info(`[login] code for ${to}: ${code}`);
}

export async function requestCode(rawEmail: string) {
  const email = norm(rawEmail);
  // Limits per visitor IP (any email) and per email, so nobody can flood inboxes or the mail account.
  const ip = await clientIp();
  if (!(await hit(`code-ip:${ip}`, 10, 15 * 60))) return;
  // Same answer for known and unknown emails, so nobody can probe who is a client.
  if (!(await identify(email))) return;
  if (!(await hit(`code-email:${email}`, 6, 60 * 60))) return;
  await pruneRateLimits();
  // One code per minute per email.
  const recent = await one("select 1 from login_codes where email = $1 and expires_at > now() + make_interval(mins => $2)", [email, CODE_MINUTES - 1]);
  if (recent) return;
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await q(
    `insert into login_codes (email, code_hash, attempts, expires_at)
     values ($1, $2, 0, now() + make_interval(mins => $3))
     on conflict (email) do update set code_hash = excluded.code_hash, attempts = 0, expires_at = excluded.expires_at`,
    [email, hash(email + ":" + code), CODE_MINUTES],
  );
  await sendEmail(email, code);
}

/** Checks the code and opens a session. The caller hands the token over: cookie on the web, JSON in the app. */
export async function openSession(rawEmail: string, code: string): Promise<{ session: Session; token: string } | null> {
  const email = norm(rawEmail);
  const ip = await clientIp();
  if (!(await hit(`verify-ip:${ip}`, 30, 15 * 60))) return null;
  if (await isBlocked(`fail-email:${email}`, MAX_FAILS_PER_HOUR)) return null;
  // Counts the guess before comparing, in one statement: many guesses sent at once cannot go past the limit.
  const row = await one<{ code_hash: string }>(
    "update login_codes set attempts = attempts + 1 where email = $1 and attempts < $2 and expires_at > now() returning code_hash",
    [email, MAX_ATTEMPTS],
  );
  if (!row) return null;
  const a = Buffer.from(row.code_hash);
  const b = Buffer.from(hash(email + ":" + code.trim()));
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await hit(`fail-email:${email}`, MAX_FAILS_PER_HOUR, 60 * 60);
    return null;
  }
  // Whoever deletes the code gets in, so each code opens one session only.
  const used = await one("delete from login_codes where email = $1 and code_hash = $2 returning email", [email, row.code_hash]);
  if (!used) return null;
  const who = await identify(email);
  if (!who) return null;

  const token = randomBytes(32).toString("base64url");
  await q(
    `insert into sessions (token_hash, email, role, client_id, expires_at)
     values ($1, $2, $3, $4, now() + make_interval(days => $5))`,
    [hash(token), email, who.role, who.clientId, SESSION_DAYS],
  );
  await q("delete from sessions where expires_at < now()");
  return { token, session: { userId: email, role: who.role, clientId: who.clientId, name: who.name || email, email } };
}

/** Web sign-in: same check, with the token kept in an httpOnly cookie. */
export async function verifyCode(rawEmail: string, code: string): Promise<Session | null> {
  const opened = await openSession(rawEmail, code);
  if (!opened) return null;
  // Drop any session cookie the browser had before signing in (no session fixation).
  const old = (await cookies()).get(COOKIE)?.value;
  if (old) await q("delete from sessions where token_hash = $1", [hash(old)]);
  (await cookies()).set(COOKIE, opened.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
  return opened.session;
}

/** The mobile app sends its token as "Authorization: Bearer <token>"; the web uses the cookie. */
async function sessionToken() {
  const bearer = (await headers()).get("authorization")?.match(/^Bearer ([\w-]{20,100})$/)?.[1];
  return bearer ?? (await cookies()).get(COOKIE)?.value;
}

export async function currentSession(): Promise<Session | null> {
  const token = await sessionToken();
  if (!token) return null;
  const s = await one<{ email: string; role: "admin" | "client"; client_id: string | null; name: string | null }>(
    `select s.email, s.role, s.client_id, c.contact_name as name
       from sessions s left join clients c on c.id = s.client_id
      where s.token_hash = $1 and s.expires_at > now()`,
    [hash(token)],
  );
  if (!s) return null;
  // A removed admin email loses access right away.
  if (s.role === "admin" && !adminEmails().includes(s.email)) return null;
  return {
    userId: s.email,
    role: s.role,
    clientId: s.client_id,
    name: s.role === "admin" ? "Rimai Labs" : s.name || s.email,
    email: s.email,
  };
}

export async function endSession() {
  const token = await sessionToken();
  if (token) await q("delete from sessions where token_hash = $1", [hash(token)]);
  const jar = await cookies();
  if (jar.has(COOKIE)) jar.delete(COOKIE);
}

export class Forbidden extends Error {}

export async function requireAdmin() {
  const s = await currentSession();
  if (s?.role !== "admin") throw new Forbidden("forbidden");
  return s;
}

/** Admin, or the client that owns this client id. */
export async function requireClient(clientId: string) {
  const s = await currentSession();
  if (!s || (s.role !== "admin" && s.clientId !== clientId)) throw new Forbidden("forbidden");
  return s;
}

/** Admin, or the client whose project this is. */
export async function requireProject(projectId: string) {
  const s = await currentSession();
  if (!s) throw new Forbidden("forbidden");
  if (s.role === "admin") return s;
  const ok = await one("select 1 from projects where id = $1 and client_id = $2", [projectId, s.clientId]);
  if (!ok) throw new Forbidden("forbidden");
  return s;
}
