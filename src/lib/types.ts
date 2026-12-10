export type Lang = "es" | "en" | "pt";
export type Role = "admin" | "client";
export type PackageId = "start" | "plus" | "pro";
export type StageKey =
  | "kickoff"
  | "content"
  | "design"
  | "build"
  | "review"
  | "launch"
  | "support";
export type StageStatus = "pending" | "in_progress" | "done";
export type ApprovalStatus = "pending" | "approved" | "changes";
export type PaymentStatus = "pending" | "paid";
export type FileKind = "photo" | "logo" | "document" | "other";
export type LeadStatus = "new" | "contacted" | "won" | "lost";
export type ProjectStatus = "active" | "paused" | "done";

export interface Session {
  userId: string;
  role: Role;
  clientId: string | null;
  name: string;
  email: string;
}

export interface Client {
  id: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  industry: string;
  lang: Lang;
  packageId: PackageId;
  createdAt: string;
}

export interface Stage {
  id: string;
  projectId: string;
  position: number;
  key: StageKey;
  status: StageStatus;
  note: string;
  doneAt: string | null;
}

export interface Approval {
  id: string;
  projectId: string;
  title: string;
  description: string;
  link: string;
  status: ApprovalStatus;
  feedback: string;
  createdAt: string;
  respondedAt: string | null;
}

export interface ProjectFile {
  id: string;
  projectId: string;
  name: string;
  kind: FileKind;
  url: string;
  size: number;
  uploadedBy: Role;
  note: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  projectId: string;
  label: string;
  amountCents: number;
  dueDate: string | null;
  status: PaymentStatus;
  paidAt: string | null;
}

export interface Project {
  id: string;
  clientId: string;
  title: string;
  status: ProjectStatus;
  siteUrl: string;
  startedAt: string;
  dueDate: string | null;
}

export interface CatalogItem {
  id: string;
  clientId: string;
  name: string;
  description: string;
  category: string;
  priceCents: number | null;
  available: boolean;
  updatedAt: string;
}

export interface Lead {
  id: string;
  businessName: string;
  contactName: string;
  phone: string;
  email: string;
  city: string;
  industry: string;
  answers: Record<string, boolean>;
  score: number;
  status: LeadStatus;
  lang: Lang;
  createdAt: string;
}

export interface ProjectBundle {
  client: Client;
  project: Project;
  stages: Stage[];
  approvals: Approval[];
  files: ProjectFile[];
  payments: Payment[];
}

export interface NewClientInput {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  industry: string;
  lang: Lang;
  packageId: PackageId;
  plan: "half" | "thirds";
  projectTitle: string;
}

export interface NewLeadInput {
  businessName: string;
  contactName: string;
  phone: string;
  email: string;
  city: string;
  industry: string;
  answers: Record<string, boolean>;
  score: number;
  lang: Lang;
}
