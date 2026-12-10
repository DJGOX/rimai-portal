import { PACKAGES, STAGE_KEYS, splitInstallments } from "../domain";
import type {
  Approval,
  CatalogItem,
  Client,
  Lead,
  Payment,
  Project,
  ProjectFile,
  Stage,
} from "../types";

/** Fictional demo data. None of these businesses or people are real. */
export interface DemoDb {
  version: number;
  clients: Client[];
  projects: Project[];
  stages: Stage[];
  approvals: Approval[];
  files: ProjectFile[];
  payments: Payment[];
  catalog: CatalogItem[];
  leads: Lead[];
}

export const DEMO_DB_VERSION = 1;
export const DEMO_CLIENT_ID = "c-sol-de-oro";

const day = 86_400_000;
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * day).toISOString();
const date = (offsetDays: number) => iso(offsetDays).slice(0, 10);

function stagesFor(projectId: string, doneCount: number, notes: Partial<Record<number, string>> = {}): Stage[] {
  return STAGE_KEYS.map((key, i) => ({
    id: `${projectId}-s${i}`,
    projectId,
    position: i,
    key,
    status: i < doneCount ? "done" : i === doneCount ? "in_progress" : "pending",
    note: notes[i] ?? "",
    doneAt: i < doneCount ? iso(-(doneCount - i) * 4) : null,
  }));
}

function paymentsFor(projectId: string, pkg: keyof typeof PACKAGES, plan: "half" | "thirds", paid: number): Payment[] {
  const parts = splitInstallments(PACKAGES[pkg].oneTimeCents, plan);
  return parts.map((amountCents, i) => ({
    id: `${projectId}-p${i}`,
    projectId,
    label: `${i + 1}/${parts.length}`,
    amountCents,
    dueDate: date(-20 + i * 15),
    status: i < paid ? "paid" : "pending",
    paidAt: i < paid ? iso(-20 + i * 15) : null,
  }));
}

export function createSeed(): DemoDb {
  const clients: Client[] = [
    {
      id: DEMO_CLIENT_ID,
      businessName: "Panadería Sol de Oro",
      contactName: "Ana Ejemplo",
      email: "ana@example.com",
      phone: "+1 (555) 010-0101",
      city: "Chelsea, MA",
      industry: "bakery",
      lang: "es",
      packageId: "plus",
      createdAt: iso(-24),
    },
    {
      id: "c-corte-fino",
      businessName: "Barbería Corte Fino",
      contactName: "Luis Muestra",
      email: "luis@example.com",
      phone: "+1 (555) 010-0202",
      city: "Lynn, MA",
      industry: "barbershop",
      lang: "es",
      packageId: "start",
      createdAt: iso(-60),
    },
    {
      id: "c-norte",
      businessName: "Norte Builders",
      contactName: "Carla Prueba",
      email: "carla@example.com",
      phone: "+1 (555) 010-0303",
      city: "Everett, MA",
      industry: "construction",
      lang: "pt",
      packageId: "pro",
      createdAt: iso(-9),
    },
  ];

  const projects: Project[] = [
    { id: "p-sol", clientId: "c-sol-de-oro", title: "Web + Google Maps + catálogo", status: "active", siteUrl: "", startedAt: iso(-24), dueDate: date(12) },
    { id: "p-corte", clientId: "c-corte-fino", title: "Web + perfil de Google", status: "done", siteUrl: "https://example.com", startedAt: iso(-60), dueDate: date(-30) },
    { id: "p-norte", clientId: "c-norte", title: "Site, app e redes sociais", status: "active", siteUrl: "", startedAt: iso(-9), dueDate: date(35) },
  ];

  const stages: Stage[] = [
    ...stagesFor("p-sol", 3, { 3: "Página de inicio y menú listos. Falta la sección de pedidos." }),
    ...stagesFor("p-corte", 6, { 6: "Soporte mensual activo." }),
    ...stagesFor("p-norte", 2),
  ];

  const approvals: Approval[] = [
    {
      id: "a1",
      projectId: "p-sol",
      title: "Página de inicio, versión 2",
      description: "Cambiamos la foto principal y el botón de WhatsApp quedó arriba, como pediste.",
      link: "",
      status: "pending",
      feedback: "",
      createdAt: iso(-1),
      respondedAt: null,
    },
    {
      id: "a2",
      projectId: "p-sol",
      title: "Paleta de colores y logo",
      description: "Dorado y café con letra redonda.",
      link: "",
      status: "approved",
      feedback: "¡Me encanta!",
      createdAt: iso(-10),
      respondedAt: iso(-9),
    },
    {
      id: "a3",
      projectId: "p-norte",
      title: "Moodboard do site",
      description: "Fotos de obra, azul escuro e laranja.",
      link: "",
      status: "pending",
      feedback: "",
      createdAt: iso(-2),
      respondedAt: null,
    },
  ];

  const payments: Payment[] = [
    ...paymentsFor("p-sol", "plus", "thirds", 1),
    ...paymentsFor("p-corte", "start", "half", 2),
    ...paymentsFor("p-norte", "pro", "half", 1),
  ];

  const catalog: CatalogItem[] = [
    { id: "i1", clientId: DEMO_CLIENT_ID, name: "Pan francés (6)", description: "Recién horneado cada mañana", category: "Panes", priceCents: 450, available: true, updatedAt: iso(-3) },
    { id: "i2", clientId: DEMO_CLIENT_ID, name: "Torta tres leches", description: "Porción individual", category: "Postres", priceCents: 525, available: true, updatedAt: iso(-3) },
    { id: "i3", clientId: DEMO_CLIENT_ID, name: "Empanada de pollo", description: "", category: "Salados", priceCents: 375, available: false, updatedAt: iso(-5) },
  ];

  const leads: Lead[] = [
    {
      id: "l1",
      businessName: "Taller Ejemplo Auto",
      contactName: "Pedro Ficticio",
      phone: "+1 (555) 010-0404",
      email: "",
      city: "Revere, MA",
      industry: "auto",
      answers: { google_profile: true, maps_visible: true, website: false, mobile: false, reviews: false, whatsapp: true, social: false, catalog: false, email: false },
      score: 40,
      status: "new",
      lang: "es",
      createdAt: iso(-0.3),
    },
  ];

  return { version: DEMO_DB_VERSION, clients, projects, stages, approvals, files: [], payments, catalog, leads };
}
