import type { PackageId, StageKey } from "./types";

export const WHATSAPP_NUMBER = "16176508046";
export const SITE_URL = "https://rimailabs-web.vercel.app";

export function whatsappLink(text: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export const STAGE_KEYS: StageKey[] = [
  "kickoff",
  "content",
  "design",
  "build",
  "review",
  "launch",
  "support",
];

/**
 * Internal package prices. Only ever shown inside the admin panel and,
 * as the client's own installments, inside that client's portal.
 * Never rendered on a public page.
 */
export const PACKAGES: Record<
  PackageId,
  { name: string; oneTimeCents: number; monthlyCents: number }
> = {
  start: { name: "Start", oneTimeCents: 89900, monthlyCents: 4900 },
  plus: { name: "Plus", oneTimeCents: 179900, monthlyCents: 9900 },
  pro: { name: "Pro", oneTimeCents: 299900, monthlyCents: 49900 },
};

/** Split a total into 50/50 or three installments (cents, remainder on the last one). */
export function splitInstallments(totalCents: number, plan: "half" | "thirds") {
  const n = plan === "half" ? 2 : 3;
  const base = Math.floor(totalCents / n);
  return Array.from({ length: n }, (_, i) =>
    i === n - 1 ? totalCents - base * (n - 1) : base,
  );
}

/** Questions for the free diagnosis. `weight` adds up to 100. */
export const DIAGNOSIS_ITEMS = [
  { key: "google_profile", weight: 16 },
  { key: "maps_visible", weight: 12 },
  { key: "website", weight: 16 },
  { key: "mobile", weight: 10 },
  { key: "reviews", weight: 12 },
  { key: "whatsapp", weight: 12 },
  { key: "social", weight: 8 },
  { key: "catalog", weight: 8 },
  { key: "email", weight: 6 },
] as const;
export type DiagnosisKey = (typeof DIAGNOSIS_ITEMS)[number]["key"];

export function diagnosisScore(answers: Record<string, boolean>) {
  return DIAGNOSIS_ITEMS.reduce((s, it) => s + (answers[it.key] ? it.weight : 0), 0);
}

export function money(cents: number | null, locale = "en-US") {
  if (cents === null) return "—";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function uid() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
}
