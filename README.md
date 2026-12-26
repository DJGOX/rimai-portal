# Rimai Labs · Client portal

Installable web app (PWA) where each Rimai Labs client follows their project, and where Rimai Labs runs every project from one panel.

**Clients** sign in with a 6-digit code sent to their email and see:

- **Home**: progress ring, current stage, estimated delivery, what is waiting on them.
- **Approvals**: approve each delivery or request changes with a comment.
- **Files**: upload photos, logo, menu, documents (up to 25 MB each).
- **Payments**: their installments (50/50 or 3 parts), what is paid and what is due, with a WhatsApp button to arrange payment.
- **Catalog**: edit their own products, prices and availability.

**Rimai Labs (admin)**: overview with active projects, pending approvals, money to collect and new leads; create clients (the package sets the installments); move stages and leave notes; request approvals; add charges and mark them paid; see files and catalog.

**Free check-up** (`/diagnostico`, public): 9 questions about Google profile, Maps, website, reviews, WhatsApp and more. The owner sees their score and what is missing; leaving their details creates a lead in the admin panel. No prices are shown on any public page.

**Phone app** (`mobile/`, Flutter, iPhone and Android): the client side of the portal plus the free check-up, on the same server and accounts. See [mobile/README.md](mobile/README.md).

**Delete my account** (`/borrar-cuenta`, public): removes the client's contact details, files, catalog and approvals. The business name, project and payment records stay, for accounting.

Spanish, English and Portuguese everywhere (switch in the header). Responsive for phone, iPad and laptop; installable from the browser ("Add to Home Screen").

## Stack

- Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Zod
- **Neon Postgres** (free plan) for data, through server actions that check who is signed in on every call
- **Vercel Blob** (free on Hobby) for uploaded files, uploaded straight from the browser or phone with a short-lived signed address
- Own email-code sign-in (codes and session tokens stored hashed, httpOnly cookie on the web and bearer token in the app, 60-day sessions); email via a Gmail app password, or **Resend** once the domain is verified
- Service worker for an offline shell, web manifest with maskable icons

Why not Supabase: the free account already holds two active projects. Why not Firebase: Cloud Storage now needs the paid Blaze plan.

## Demo mode

With no `DATABASE_URL`, the app runs in demo mode: fictional businesses (Panadería Sol de Oro, Barbería Corte Fino, Norte Builders; people and emails are made up) saved only in the visitor's browser. The sign-in screen shows "View as client" and "View as Rimai Labs". Nothing is sent anywhere.

## Run locally

```bash
npm install
npm run dev            # demo mode at http://localhost:3000
```

With a database: copy `.env.example` to `.env.local`, fill it in (or `vercel env pull .env.local`), then

```bash
npm run db:migrate     # creates the tables in db/schema.sql
npm run dev
```

Without `SMTP_USER`/`SMTP_PASS` or `RESEND_API_KEY`, sign-in codes are printed in the terminal instead of emailed.

## Go live on Vercel

1. Import this repo in Vercel.
2. Storage → add **Neon** (free) and a **private Blob** store to the project, with its token named `PRIVATE_BLOB_READ_WRITE_TOKEN`. An older public store (`BLOB_READ_WRITE_TOKEN`) keeps working; once the private one exists, the next production build moves its files there.
3. Add `ADMIN_EMAILS` (your email) and the email settings: `SMTP_USER` + `SMTP_PASS` (Gmail app password), or `RESEND_API_KEY` + `EMAIL_FROM` (a domain verified in Resend).
4. Redeploy. Every build runs `scripts/migrate.mjs` first, so the tables are created automatically (the schema is safe to run again). Branch previews skip it, because they may share the production database.
5. In the panel, create a client with the email they will use. They open the portal, type that email and get their code.

With the private store, a file opens only for its client and for Rimai Labs, through `/api/files/:id`. With only a public store, files live at long random URLs that anyone holding the link can open.

## Project layout

```
src/app/            routes: / (sign-in), /portal/*, /admin/*, /diagnostico, /borrar-cuenta, /api/files, /api/app/v1 (phone app)
src/components/     shell, UI kit, project widgets (timeline, approvals, files, catalog)
src/lib/data/       one PortalApi interface: demo (localStorage) and remote (server actions)
src/lib/server/     database, sign-in and every server action, each one checks permissions
src/lib/i18n/       es, en, pt dictionaries
db/schema.sql       Postgres schema
mobile/             phone app (Flutter); its texts come from src/lib/i18n (npm run i18n:export)
```

## Use of AI

This project was built with Claude (Anthropic) as a coding assistant, under the direction of Rimai Labs: architecture, code, translations and review in phone, iPad and laptop sizes. All decisions about the business, content and design were made by Rimai Labs, and the code was reviewed before publishing. The app itself does not use AI and does not mention it to clients.

## Next steps

- Online card payments (Stripe Payment Links per installment).
- Push notifications when an approval is requested or a stage changes.
- Public catalog page per client, fed by the catalog editor.
