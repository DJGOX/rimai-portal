"use client";

import { PACKAGES, STAGE_KEYS, splitInstallments, uid } from "../domain";
import type { Session } from "../types";
import type { PortalApi } from "./api";
import { createSeed, DEMO_CLIENT_ID, DEMO_DB_VERSION, type DemoDb } from "./seed";

const DB_KEY = "rimai-portal-demo-db";
const SESSION_KEY = "rimai-portal-demo-session";

function load(): DemoDb {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const db = JSON.parse(raw) as DemoDb;
      if (db.version === DEMO_DB_VERSION) return db;
    }
  } catch {
    /* corrupted storage: start over */
  }
  const db = createSeed();
  save(db);
  return db;
}

function save(db: DemoDb) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    throw new Error("storage_full");
  }
}

function mutate<T>(fn: (db: DemoDb) => T): T {
  const db = load();
  const out = fn(db);
  save(db);
  return out;
}

const now = () => new Date().toISOString();
const tick = () => new Promise((r) => setTimeout(r, 120));

/** Shrinks a photo so a handful fit in the browser's storage. */
async function toDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) return "";
  const bmp = await createImageBitmap(file);
  const max = 900;
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.72);
}

export function resetDemo() {
  localStorage.removeItem(DB_KEY);
}

export const demoApi: PortalApi = {
  mode: "demo",

  async getSession() {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  },
  async sendLoginCode() {
    throw new Error("demo_no_email");
  },
  async verifyLoginCode() {
    return null;
  },
  async demoLogin(role) {
    load();
    const session: Session =
      role === "admin"
        ? { userId: "demo-admin", role: "admin", clientId: null, name: "Rimai Labs", email: "admin@example.com" }
        : { userId: "demo-client", role: "client", clientId: DEMO_CLIENT_ID, name: "Ana Ejemplo", email: "ana@example.com" };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  },
  async signOut() {
    localStorage.removeItem(SESSION_KEY);
  },
  async deleteAccount() {
    await tick();
    localStorage.removeItem(SESSION_KEY);
  },

  async listClients() {
    await tick();
    return load().clients.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async createClient(input) {
    await tick();
    return mutate((db) => {
      const client = {
        id: uid(),
        businessName: input.businessName,
        contactName: input.contactName,
        email: input.email,
        phone: input.phone,
        city: input.city,
        industry: input.industry,
        lang: input.lang,
        packageId: input.packageId,
        createdAt: now(),
      };
      const projectId = uid();
      db.clients.push(client);
      db.projects.push({
        id: projectId,
        clientId: client.id,
        title: input.projectTitle,
        status: "active",
        siteUrl: "",
        startedAt: now(),
        dueDate: null,
      });
      STAGE_KEYS.forEach((key, i) =>
        db.stages.push({ id: uid(), projectId, position: i, key, status: i === 0 ? "in_progress" : "pending", note: "", doneAt: null }),
      );
      const parts = splitInstallments(PACKAGES[input.packageId].oneTimeCents, input.plan);
      parts.forEach((amountCents, i) =>
        db.payments.push({ id: uid(), projectId, label: `${i + 1}/${parts.length}`, amountCents, dueDate: null, status: "pending", paidAt: null }),
      );
      return client;
    });
  },
  async getBundle(clientId) {
    await tick();
    const db = load();
    const client = db.clients.find((c) => c.id === clientId);
    const project = db.projects.find((p) => p.clientId === clientId);
    if (!client || !project) return null;
    const by = <T extends { projectId: string }>(rows: T[]) => rows.filter((r) => r.projectId === project.id);
    return {
      client,
      project,
      stages: by(db.stages).sort((a, b) => a.position - b.position),
      approvals: by(db.approvals).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      files: by(db.files).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      payments: by(db.payments),
    };
  },
  async updateProject(id, patch) {
    mutate((db) => {
      const p = db.projects.find((x) => x.id === id);
      if (p) Object.assign(p, patch);
    });
  },
  async overview() {
    await tick();
    const { clients, projects, stages, approvals, payments, leads } = load();
    return { clients, projects, stages, approvals, payments, leads };
  },

  async updateStage(id, patch) {
    mutate((db) => {
      const s = db.stages.find((x) => x.id === id);
      if (!s) return;
      Object.assign(s, patch);
      if (patch.status) s.doneAt = patch.status === "done" ? now() : null;
    });
  },

  async createApproval(projectId, input) {
    return mutate((db) => {
      const a = { id: uid(), projectId, ...input, status: "pending" as const, feedback: "", createdAt: now(), respondedAt: null };
      db.approvals.push(a);
      return a;
    });
  },
  async respondApproval(id, status, feedback) {
    mutate((db) => {
      const a = db.approvals.find((x) => x.id === id);
      if (a) Object.assign(a, { status, feedback, respondedAt: now() });
    });
  },

  async uploadFile(projectId, file, kind, note, by) {
    const url = await toDataUrl(file);
    return mutate((db) => {
      const f = { id: uid(), projectId, name: file.name, kind, url, size: file.size, uploadedBy: by, note, createdAt: now() };
      db.files.push(f);
      return f;
    });
  },
  async deleteFile(id) {
    mutate((db) => {
      db.files = db.files.filter((f) => f.id !== id);
    });
  },

  async createPayment(projectId, input) {
    return mutate((db) => {
      const p = { id: uid(), projectId, ...input, status: "pending" as const, paidAt: null };
      db.payments.push(p);
      return p;
    });
  },
  async setPaymentStatus(id, status) {
    mutate((db) => {
      const p = db.payments.find((x) => x.id === id);
      if (p) Object.assign(p, { status, paidAt: status === "paid" ? now() : null });
    });
  },

  async listCatalog(clientId) {
    await tick();
    return load().catalog.filter((i) => i.clientId === clientId);
  },
  async saveCatalogItem(item) {
    return mutate((db) => {
      const row = { ...item, updatedAt: now() };
      const i = db.catalog.findIndex((x) => x.id === item.id);
      if (i >= 0) db.catalog[i] = row;
      else db.catalog.push(row);
      return row;
    });
  },
  async deleteCatalogItem(id) {
    mutate((db) => {
      db.catalog = db.catalog.filter((x) => x.id !== id);
    });
  },

  async createLead(input) {
    await tick();
    mutate((db) => {
      db.leads.push({ id: uid(), ...input, status: "new", createdAt: now() });
    });
  },
  async listLeads() {
    await tick();
    return load().leads.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async setLeadStatus(id, status) {
    mutate((db) => {
      const l = db.leads.find((x) => x.id === id);
      if (l) l.status = status;
    });
  },
};
