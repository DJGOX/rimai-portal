// Writes the portal's dictionaries as JSON for the mobile app, so both share the same texts.
// Usage: npm run i18n:export   (run it after editing src/lib/i18n)
import { mkdirSync, writeFileSync } from "node:fs";
import { en } from "../src/lib/i18n/en.ts";
import { es } from "../src/lib/i18n/es.ts";
import { pt } from "../src/lib/i18n/pt.ts";

const out = new URL("../mobile/assets/i18n/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const [lang, dict] of Object.entries({ es, en, pt })) {
  // The admin panel's own texts are not needed in the client app.
  const forApp = { ...dict, admin: undefined, meta: undefined };
  writeFileSync(new URL(`${lang}.json`, out), JSON.stringify(forApp, null, 1) + "\n");
}
