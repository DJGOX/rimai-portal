import type {
  Approval,
  ApprovalStatus,
  CatalogItem,
  Client,
  FileKind,
  Lead,
  LeadStatus,
  NewClientInput,
  NewLeadInput,
  Payment,
  ProjectBundle,
  ProjectFile,
  Project,
  Session,
  Stage,
  StageStatus,
} from "../types";

/**
 * One interface, two backends:
 *  - demo: fictional data kept in this browser (localStorage)
 *  - remote: server actions over Neon Postgres + Vercel Blob
 */
export interface PortalApi {
  mode: "demo" | "remote";

  // auth
  getSession(): Promise<Session | null>;
  sendLoginCode(email: string): Promise<void>;
  verifyLoginCode(email: string, code: string): Promise<Session | null>;
  demoLogin?(role: "admin" | "client"): Promise<Session>;
  signOut(): Promise<void>;
  /** Clients only: deletes their account and data for good. */
  deleteAccount(): Promise<void>;

  // clients & projects
  listClients(): Promise<Client[]>;
  createClient(input: NewClientInput): Promise<Client>;
  getBundle(clientId: string): Promise<ProjectBundle | null>;
  updateProject(id: string, patch: Partial<Pick<Project, "title" | "status" | "siteUrl" | "dueDate">>): Promise<void>;
  overview(): Promise<{
    clients: Client[];
    projects: Project[];
    stages: Stage[];
    approvals: Approval[];
    payments: Payment[];
    leads: Lead[];
  }>;

  // stages
  updateStage(id: string, patch: { status?: StageStatus; note?: string }): Promise<void>;

  // approvals
  createApproval(projectId: string, input: { title: string; description: string; link: string }): Promise<Approval>;
  respondApproval(id: string, status: Exclude<ApprovalStatus, "pending">, feedback: string): Promise<void>;

  // files
  uploadFile(projectId: string, file: File, kind: FileKind, note: string, by: "admin" | "client"): Promise<ProjectFile>;
  deleteFile(id: string): Promise<void>;

  // payments
  createPayment(projectId: string, input: { label: string; amountCents: number; dueDate: string | null }): Promise<Payment>;
  setPaymentStatus(id: string, status: "pending" | "paid"): Promise<void>;

  // catalog
  listCatalog(clientId: string): Promise<CatalogItem[]>;
  saveCatalogItem(item: Omit<CatalogItem, "updatedAt">): Promise<CatalogItem>;
  deleteCatalogItem(id: string): Promise<void>;

  // leads (free diagnosis)
  createLead(input: NewLeadInput): Promise<void>;
  listLeads(): Promise<Lead[]>;
  setLeadStatus(id: string, status: LeadStatus): Promise<void>;
}
