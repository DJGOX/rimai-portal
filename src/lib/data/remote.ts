"use client";

import { upload } from "@vercel/blob/client";
import * as A from "../server/actions";
import type { PortalApi } from "./api";

/** Real backend: Next.js server actions over Neon Postgres, files on Vercel Blob. */
export const remoteApi: PortalApi = {
  mode: "remote",
  getSession: () => A.getSessionAction(),
  sendLoginCode: (email) => A.sendLoginCodeAction(email),
  verifyLoginCode: (email, code) => A.verifyLoginCodeAction(email, code),
  signOut: () => A.signOutAction(),

  listClients: () => A.listClientsAction(),
  createClient: (input) => A.createClientAction(input),
  getBundle: (clientId) => A.getBundleAction(clientId),
  updateProject: (id, patch) => A.updateProjectAction(id, patch),
  overview: () => A.overviewAction(),

  updateStage: (id, patch) => A.updateStageAction(id, patch),
  createApproval: (projectId, input) => A.createApprovalAction(projectId, input),
  respondApproval: (id, status, feedback) => A.respondApprovalAction(id, status, feedback),

  async uploadFile(projectId, file, kind, note) {
    const safe = file.name.replace(/[^\w.\-]+/g, "_").slice(-80) || "file";
    const blob = await upload(`projects/${projectId}/${safe}`, file, {
      access: "public",
      handleUploadUrl: "/api/upload",
      contentType: file.type || undefined,
    });
    return A.registerFileAction({ projectId, url: blob.url, pathname: blob.pathname, name: file.name, size: file.size, kind, note });
  },
  deleteFile: (id) => A.deleteFileAction(id),

  createPayment: (projectId, input) => A.createPaymentAction(projectId, input),
  setPaymentStatus: (id, status) => A.setPaymentStatusAction(id, status),

  listCatalog: (clientId) => A.listCatalogAction(clientId),
  saveCatalogItem: (item) => A.saveCatalogItemAction(item),
  deleteCatalogItem: (id) => A.deleteCatalogItemAction(id),

  createLead: (input) => A.createLeadAction(input),
  listLeads: () => A.listLeadsAction(),
  setLeadStatus: (id, status) => A.setLeadStatusAction(id, status),
};
