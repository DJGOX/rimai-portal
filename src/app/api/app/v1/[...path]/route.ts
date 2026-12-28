import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { PACKAGES } from "@/lib/domain";
import * as A from "@/lib/server/actions";
import { currentSession, Forbidden, openSession } from "@/lib/server/auth";

/**
 * API for the Rimai Labs mobile app. Every call reuses the portal's server actions,
 * so permissions and validation live in one place. Sign-in returns a token that the app
 * sends back as "Authorization: Bearer <token>".
 */
type Body = Record<string, unknown>;
type Handler = (id: string, body: Body) => Promise<unknown>;

class HttpError extends Error {
  constructor(
    public status: number,
    code: string,
  ) {
    super(code);
  }
}

/** The signed-in client's own id: the app never chooses whose data it asks for. */
async function ownClientId() {
  const s = await currentSession();
  if (!s) throw new HttpError(401, "signed_out");
  if (!s.clientId) throw new HttpError(403, "not_a_client");
  return s.clientId;
}

const login = z.object({ email: z.string().trim().email().max(200), code: z.string().regex(/^\d{6}$/) });

/* eslint-disable @typescript-eslint/no-explicit-any -- each action validates its input with Zod */
const ROUTES: Record<string, Handler> = {
  "POST login/code": (_, b) => A.sendLoginCodeAction(String(b.email ?? "").trim()),
  "POST login/verify": async (_, b) => {
    const v = login.parse(b);
    const opened = await openSession(v.email, v.code);
    if (!opened) throw new HttpError(401, "bad_code");
    return opened;
  },
  "POST logout": () => A.signOutAction(),
  "GET me": async () => {
    const s = await currentSession();
    if (!s) throw new HttpError(401, "signed_out");
    return s;
  },
  "DELETE me": async (_, b) => {
    if (b.confirm !== true) throw new HttpError(400, "confirm_required");
    await ownClientId();
    await A.deleteAccountAction();
  },
  "GET project": async () => {
    const clientId = await ownClientId();
    const [bundle, catalog] = await Promise.all([A.getBundleAction(clientId), A.listCatalogAction(clientId)]);
    return { bundle, catalog, monthlyCents: bundle ? PACKAGES[bundle.client.packageId].monthlyCents : 0 };
  },
  "POST approvals/:id": (id, b) => A.respondApprovalAction(id, b.status as any, String(b.feedback ?? "")),
  "POST files/upload-url": async (_, b) => ({ url: await A.uploadUrlAction(b.projectId as any, b.name as any, b.size as any) }),
  "POST files": (_, b) => A.registerFileAction(b as any),
  "GET files/:id": async (id) => ({ url: await A.fileUrlAction(id) }),
  "DELETE files/:id": (id) => A.deleteFileAction(id),
  "PUT catalog/:id": async (id, b) => A.saveCatalogItemAction({ ...(b as any), id, clientId: await ownClientId() }),
  "DELETE catalog/:id": (id) => A.deleteCatalogItemAction(id),
  "POST leads": (_, b) => A.createLeadAction(b as any),
};
/* eslint-enable @typescript-eslint/no-explicit-any */

async function readBody(request: Request): Promise<Body> {
  const raw = await request.text();
  try {
    return z.record(z.string(), z.unknown()).parse(raw ? JSON.parse(raw) : {});
  } catch {
    throw new HttpError(400, "bad_request");
  }
}

async function handle(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path;
  const exact = ROUTES[`${request.method} ${path.join("/")}`];
  const handler = exact ?? (path.length === 2 ? ROUTES[`${request.method} ${path[0]}/:id`] : undefined);
  const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
  if (!handler) return reply({ error: "not_found" }, 404);
  try {
    // The phone app sends no Origin. Another website must not use the portal's cookie through this API.
    const origin = request.headers.get("origin");
    if (origin && URL.parse(origin)?.host !== request.headers.get("host")) throw new HttpError(403, "forbidden");
    const body = request.method === "GET" ? {} : await readBody(request);
    return reply((await handler(path[1] ?? "", body)) ?? { ok: true });
  } catch (e) {
    if (e instanceof HttpError) return reply({ error: e.message }, e.status);
    if (e instanceof Forbidden) return reply({ error: "forbidden" }, 403);
    if (e instanceof ZodError) return reply({ error: "bad_request" }, 400);
    if (e instanceof Error && e.message === "busy") return reply({ error: "busy" }, 429);
    console.error("[app api]", request.method, path[0], e);
    return reply({ error: "server_error" }, 500);
  }
}

export { handle as DELETE, handle as GET, handle as POST, handle as PUT };
