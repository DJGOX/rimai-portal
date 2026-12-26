"use server";

import { z } from "zod";
import { diagnosisScore, PACKAGES, splitInstallments, STAGE_KEYS } from "../domain";
import type {
  Approval,
  CatalogItem,
  Client,
  Lead,
  Payment,
  Project,
  ProjectBundle,
  ProjectFile,
  Session,
  Stage,
} from "../types";
import { currentSession, endSession, Forbidden, requestCode, requireAdmin, requireClient, requireProject, verifyCode } from "./auth";
import { deleteBlobs, isProjectFile, MAX_FILE_BYTES, readUrlFor, storesPrivately, uploadUrlFor } from "./blob";
import { one, q, tx } from "./db";
import { clientIp, hit } from "./rate-limit";

// ------------------------------------------------------------- selects

const C = `id, business_name as "businessName", contact_name as "contactName", email, phone, city, industry, lang,
  package_id as "packageId", created_at as "createdAt"`;
const P = `id, client_id as "clientId", title, status, site_url as "siteUrl", started_at as "startedAt", due_date::text as "dueDate"`;
const S = `id, project_id as "projectId", position, key, status, note, done_at as "doneAt"`;
const A = `id, project_id as "projectId", title, description, link, status, feedback, created_at as "createdAt", responded_at as "respondedAt"`;
const F = `id, project_id as "projectId", name, kind,
  case when private then '/api/files/' || id else url end as url, size::int as size, uploaded_by as "uploadedBy", note, created_at as "createdAt"`;
const PAY = `id, project_id as "projectId", label, amount_cents as "amountCents", due_date::text as "dueDate", status, paid_at as "paidAt"`;
const I = `id, client_id as "clientId", name, description, category, price_cents as "priceCents", available, updated_at as "updatedAt"`;
const L = `id, business_name as "businessName", contact_name as "contactName", phone, email, city, industry, answers, score,
  status, lang, created_at as "createdAt"`;

const id = z.string().uuid();
const text = (max: number) => z.string().trim().max(max);
const lang = z.enum(["es", "en", "pt"]);
const dateOrNull = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();
// Only http(s) links: no javascript: or data: URLs that could run code when clicked.
const httpUrl = z.string().url().max(500).refine((u) => /^https?:\/\//i.test(u), "http(s) only");
const url = z.union([z.literal(""), httpUrl]);

// ------------------------------------------------------------- auth

export async function getSessionAction(): Promise<Session | null> {
  return currentSession();
}

export async function sendLoginCodeAction(email: string) {
  await requestCode(z.string().email().max(200).parse(email));
}

export async function verifyLoginCodeAction(email: string, code: string) {
  return verifyCode(z.string().email().max(200).parse(email), z.string().regex(/^\d{6}$/).parse(code));
}

export async function signOutAction() {
  await endSession();
}

/**
 * The client deletes their own account: files, catalog, approvals, contact details and sign-in go for good.
 * Only the business name, project and payment records stay, for Rimai Labs' accounts.
 */
export async function deleteAccountAction() {
  const s = await currentSession();
  if (!s?.clientId || s.role !== "client") throw new Forbidden("forbidden");
  const mine = "(select id from projects where client_id = $1)";
  // Files first: if storage fails, nothing else is touched and the client can try again.
  await deleteBlobs(await q<{ url: string; private: boolean }>(`select url, private from files where project_id in ${mine}`, [s.clientId]));
  await tx([
    [`delete from files where project_id in ${mine}`, [s.clientId]],
    [`delete from approvals where project_id in ${mine}`, [s.clientId]],
    [`update stages set note = '' where project_id in ${mine}`, [s.clientId]],
    ["update projects set status = 'done', site_url = '' where client_id = $1", [s.clientId]],
    ["delete from catalog_items where client_id = $1", [s.clientId]],
    ["delete from login_codes where email = $1", [s.email]],
    ["delete from sessions where client_id = $1", [s.clientId]],
    [
      `update clients set contact_name = '', phone = '', city = '', industry = '',
         email = 'deleted-' || id || '@account.invalid' where id = $1`,
      [s.clientId],
    ],
  ]);
}

// ------------------------------------------------------------- clients

export async function listClientsAction(): Promise<Client[]> {
  await requireAdmin();
  return q<Client>(`select ${C} from clients order by created_at desc`);
}

const newClient = z.object({
  businessName: text(120).min(1),
  contactName: text(120).min(1),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: text(40),
  city: text(80),
  industry: text(80),
  lang,
  packageId: z.enum(["start", "plus", "pro"]),
  plan: z.enum(["half", "thirds"]),
  projectTitle: text(160).min(1),
});

export async function createClientAction(input: z.infer<typeof newClient>): Promise<Client> {
  await requireAdmin();
  const v = newClient.parse(input);
  const c = (await one<Client>(
    `insert into clients (business_name, contact_name, email, phone, city, industry, lang, package_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8) returning ${C}`,
    [v.businessName, v.contactName, v.email, v.phone, v.city, v.industry, v.lang, v.packageId],
  ))!;
  const p = (await one<{ id: string }>("insert into projects (client_id, title) values ($1, $2) returning id", [c.id, v.projectTitle]))!;
  await q(
    `insert into stages (project_id, position, key, status)
     select $1, i - 1, k, case when i = 1 then 'in_progress' else 'pending' end
     from unnest($2::text[]) with ordinality as t(k, i)`,
    [p.id, STAGE_KEYS],
  );
  const parts = splitInstallments(PACKAGES[v.packageId].oneTimeCents, v.plan);
  await q(
    `insert into payments (project_id, position, label, amount_cents)
     select $1, i, i || '/' || $3, a from unnest($2::int[]) with ordinality as t(a, i)`,
    [p.id, parts, parts.length],
  );
  return c;
}

export async function getBundleAction(clientId: string): Promise<ProjectBundle | null> {
  await requireClient(id.parse(clientId));
  const client = await one<Client>(`select ${C} from clients where id = $1`, [clientId]);
  const project = await one<Project>(`select ${P} from projects where client_id = $1 order by started_at desc limit 1`, [clientId]);
  if (!client || !project) return null;
  const [stages, approvals, files, payments] = await Promise.all([
    q<Stage>(`select ${S} from stages where project_id = $1 order by position`, [project.id]),
    q<Approval>(`select ${A} from approvals where project_id = $1 order by created_at desc`, [project.id]),
    q<ProjectFile>(`select ${F} from files where project_id = $1 order by created_at desc`, [project.id]),
    q<Payment>(`select ${PAY} from payments where project_id = $1 order by position, label`, [project.id]),
  ]);
  return { client, project, stages, approvals, files, payments };
}

const projectPatch = z.object({
  title: text(160).min(1).optional(),
  status: z.enum(["active", "paused", "done"]).optional(),
  siteUrl: url.optional(),
  dueDate: dateOrNull.optional(),
});

export async function updateProjectAction(projectId: string, patch: z.infer<typeof projectPatch>) {
  await requireAdmin();
  const v = projectPatch.parse(patch);
  await q(
    `update projects set
       title = coalesce($2, title),
       status = coalesce($3, status),
       site_url = coalesce($4, site_url),
       due_date = case when $5::boolean then $6::date else due_date end
     where id = $1`,
    [id.parse(projectId), v.title ?? null, v.status ?? null, v.siteUrl ?? null, v.dueDate !== undefined, v.dueDate ?? null],
  );
}

export async function overviewAction() {
  await requireAdmin();
  const [clients, projects, stages, approvals, payments, leads] = await Promise.all([
    q<Client>(`select ${C} from clients order by created_at desc`),
    q<Project>(`select ${P} from projects`),
    q<Stage>(`select ${S} from stages order by position`),
    q<Approval>(`select ${A} from approvals`),
    q<Payment>(`select ${PAY} from payments order by position`),
    q<Lead>(`select ${L} from leads order by created_at desc limit 200`),
  ]);
  return { clients, projects, stages, approvals, payments, leads };
}

// ------------------------------------------------------------- stages & approvals

export async function updateStageAction(stageId: string, patch: { status?: Stage["status"]; note?: string }) {
  await requireAdmin();
  const v = z.object({ status: z.enum(["pending", "in_progress", "done"]).optional(), note: text(1000).optional() }).parse(patch);
  await q(
    `update stages set
       status = coalesce($2, status),
       note = coalesce($3, note),
       done_at = case when $2 is null then done_at when $2 = 'done' then now() else null end
     where id = $1`,
    [id.parse(stageId), v.status ?? null, v.note ?? null],
  );
}

export async function createApprovalAction(projectId: string, input: { title: string; description: string; link: string }): Promise<Approval> {
  await requireAdmin();
  const v = z.object({ title: text(160).min(1), description: text(2000), link: url }).parse(input);
  return (await one<Approval>(
    `insert into approvals (project_id, title, description, link) values ($1,$2,$3,$4) returning ${A}`,
    [id.parse(projectId), v.title, v.description, v.link],
  ))!;
}

export async function respondApprovalAction(approvalId: string, status: "approved" | "changes", feedback: string) {
  const row = await one<{ project_id: string }>("select project_id from approvals where id = $1", [id.parse(approvalId)]);
  if (!row) throw new Error("not found");
  await requireProject(row.project_id);
  await q("update approvals set status = $2, feedback = $3, responded_at = now() where id = $1", [
    approvalId,
    z.enum(["approved", "changes"]).parse(status),
    text(2000).parse(feedback),
  ]);
}

// ------------------------------------------------------------- files

/** Step 1 of an upload: a short-lived URL that takes the file straight to storage. */
export async function uploadUrlAction(projectId: string, name: string, size: number): Promise<string> {
  z.number().int().nonnegative().max(MAX_FILE_BYTES).parse(size);
  await requireProject(id.parse(projectId));
  return uploadUrlFor(projectId, text(200).min(1).parse(name));
}

/** Step 2: records the uploaded file in the project. */
export async function registerFileAction(input: {
  projectId: string;
  url: string;
  name: string;
  size: number;
  kind: ProjectFile["kind"];
  note: string;
}): Promise<ProjectFile> {
  const v = z
    .object({
      projectId: id,
      url: httpUrl,
      name: text(200).min(1),
      size: z.number().int().nonnegative(),
      kind: z.enum(["photo", "logo", "document", "other"]),
      note: text(500),
    })
    .parse(input);
  const s = await requireProject(v.projectId);
  if (!isProjectFile(v.url, v.projectId)) throw new Forbidden("bad file url");
  return (await one<ProjectFile>(
    `insert into files (project_id, name, kind, url, size, uploaded_by, note, private) values ($1,$2,$3,$4,$5,$6,$7,$8) returning ${F}`,
    [v.projectId, v.name, v.kind, v.url, v.size, s.role, v.note, storesPrivately()],
  ))!;
}

/** Where to open a file: private ones get a link that lasts 5 minutes. */
export async function fileUrlAction(fileId: string): Promise<string> {
  const row = await one<{ project_id: string; url: string; private: boolean }>("select project_id, url, private from files where id = $1", [
    id.parse(fileId),
  ]);
  // Same answer for a file that does not exist and one that belongs to somebody else.
  if (!row) throw new Forbidden("forbidden");
  await requireProject(row.project_id);
  return row.private ? readUrlFor(row.url) : row.url;
}

export async function deleteFileAction(fileId: string) {
  const row = await one<{ project_id: string; url: string; private: boolean; uploaded_by: string }>(
    "select project_id, url, private, uploaded_by from files where id = $1",
    [id.parse(fileId)],
  );
  if (!row) return;
  const s = await requireProject(row.project_id);
  if (s.role !== "admin" && row.uploaded_by !== "client") throw new Forbidden("forbidden");
  await deleteBlobs([row]);
  await q("delete from files where id = $1", [fileId]);
}

// ------------------------------------------------------------- payments

export async function createPaymentAction(projectId: string, input: { label: string; amountCents: number; dueDate: string | null }): Promise<Payment> {
  await requireAdmin();
  const v = z.object({ label: text(80).min(1), amountCents: z.number().int().min(0).max(100_000_000), dueDate: dateOrNull }).parse(input);
  return (await one<Payment>(
    `insert into payments (project_id, position, label, amount_cents, due_date)
     values ($1, (select coalesce(max(position), 0) + 1 from payments where project_id = $1), $2, $3, $4) returning ${PAY}`,
    [id.parse(projectId), v.label, v.amountCents, v.dueDate],
  ))!;
}

export async function setPaymentStatusAction(paymentId: string, status: "pending" | "paid") {
  await requireAdmin();
  await q("update payments set status = $2, paid_at = case when $2 = 'paid' then now() else null end where id = $1", [
    id.parse(paymentId),
    z.enum(["pending", "paid"]).parse(status),
  ]);
}

// ------------------------------------------------------------- catalog

export async function listCatalogAction(clientId: string): Promise<CatalogItem[]> {
  await requireClient(id.parse(clientId));
  return q<CatalogItem>(`select ${I} from catalog_items where client_id = $1 order by category, name`, [clientId]);
}

export async function saveCatalogItemAction(item: Omit<CatalogItem, "updatedAt">): Promise<CatalogItem> {
  const v = z
    .object({
      id,
      clientId: id,
      name: text(120).min(1),
      description: text(500),
      category: text(60),
      priceCents: z.number().int().min(0).max(10_000_000).nullable(),
      available: z.boolean(),
    })
    .parse(item);
  await requireClient(v.clientId);
  // The item id must not belong to another client.
  const existing = await one<{ client_id: string }>("select client_id from catalog_items where id = $1", [v.id]);
  if (existing && existing.client_id !== v.clientId) throw new Forbidden("forbidden");
  return (await one<CatalogItem>(
    `insert into catalog_items (id, client_id, name, description, category, price_cents, available, updated_at)
     values ($1,$2,$3,$4,$5,$6,$7, now())
     on conflict (id) do update set name = excluded.name, description = excluded.description, category = excluded.category,
       price_cents = excluded.price_cents, available = excluded.available, updated_at = now()
     returning ${I}`,
    [v.id, v.clientId, v.name, v.description, v.category, v.priceCents, v.available],
  ))!;
}

export async function deleteCatalogItemAction(itemId: string) {
  const row = await one<{ client_id: string }>("select client_id from catalog_items where id = $1", [id.parse(itemId)]);
  if (!row) return;
  await requireClient(row.client_id);
  await q("delete from catalog_items where id = $1", [itemId]);
}

// ------------------------------------------------------------- leads

const newLead = z.object({
  businessName: text(120).min(1),
  contactName: text(120).min(1),
  phone: text(40).min(7),
  email: z.union([z.literal(""), z.string().trim().email().max(200)]),
  city: text(80),
  industry: text(80),
  answers: z.record(z.string(), z.boolean()),
  score: z.number(),
  lang,
});

/** Public: anyone can send a free diagnosis. */
export async function createLeadAction(input: z.infer<typeof newLead>) {
  const v = newLead.parse(input);
  const score = diagnosisScore(v.answers); // never trust the score from the browser
  // 5 per visitor per hour; the global cap below stops a flood from many IPs.
  if (!(await hit(`lead-ip:${await clientIp()}`, 5, 60 * 60))) throw new Error("busy");
  const recent = await one<{ n: number }>("select count(*)::int as n from leads where created_at > now() - interval '1 hour'");
  if ((recent?.n ?? 0) > 60) throw new Error("busy");
  await q(
    `insert into leads (business_name, contact_name, phone, email, city, industry, answers, score, lang)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [v.businessName, v.contactName, v.phone, v.email, v.city, v.industry, JSON.stringify(v.answers), score, v.lang],
  );
}

export async function listLeadsAction(): Promise<Lead[]> {
  await requireAdmin();
  return q<Lead>(`select ${L} from leads order by created_at desc limit 500`);
}

export async function setLeadStatusAction(leadId: string, status: Lead["status"]) {
  await requireAdmin();
  await q("update leads set status = $2 where id = $1", [id.parse(leadId), z.enum(["new", "contacted", "won", "lost"]).parse(status)]);
}
