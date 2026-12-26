-- Rimai Labs client portal: Postgres schema (Neon).
-- Apply with `npm run db:migrate`. Safe to run more than once.

create extension if not exists pgcrypto;

create table if not exists clients (
  id            uuid primary key default gen_random_uuid(),
  business_name text not null,
  contact_name  text not null default '',
  email         text not null,
  phone         text not null default '',
  city          text not null default '',
  industry      text not null default '',
  lang          text not null default 'es' check (lang in ('es','en','pt')),
  package_id    text not null check (package_id in ('start','plus','pro')),
  created_at    timestamptz not null default now()
);
create unique index if not exists clients_email_idx on clients (lower(email));

create table if not exists projects (
  id         uuid primary key default gen_random_uuid(),
  client_id  uuid not null references clients on delete cascade,
  title      text not null,
  status     text not null default 'active' check (status in ('active','paused','done')),
  site_url   text not null default '',
  started_at timestamptz not null default now(),
  due_date   date
);
create index if not exists projects_client_idx on projects (client_id);

create table if not exists stages (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects on delete cascade,
  position   int  not null,
  key        text not null check (key in ('kickoff','content','design','build','review','launch','support')),
  status     text not null default 'pending' check (status in ('pending','in_progress','done')),
  note       text not null default '',
  done_at    timestamptz
);
create index if not exists stages_project_idx on stages (project_id);

create table if not exists approvals (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references projects on delete cascade,
  title        text not null,
  description  text not null default '',
  link         text not null default '',
  status       text not null default 'pending' check (status in ('pending','approved','changes')),
  feedback     text not null default '',
  created_at   timestamptz not null default now(),
  responded_at timestamptz
);
create index if not exists approvals_project_idx on approvals (project_id);

create table if not exists files (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references projects on delete cascade,
  name        text not null,
  kind        text not null default 'other' check (kind in ('photo','logo','document','other')),
  url         text not null,
  size        bigint not null default 0,
  uploaded_by text not null check (uploaded_by in ('admin','client')),
  note        text not null default '',
  created_at  timestamptz not null default now()
);
-- true: the file is in the private Blob store and only opens through /api/files/<id>.
alter table files add column if not exists private boolean not null default false;
create index if not exists files_project_idx on files (project_id);

create table if not exists payments (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references projects on delete cascade,
  position     int  not null default 0,
  label        text not null,
  amount_cents int  not null check (amount_cents >= 0),
  due_date     date,
  status       text not null default 'pending' check (status in ('pending','paid')),
  paid_at      timestamptz
);
create index if not exists payments_project_idx on payments (project_id);

create table if not exists catalog_items (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid not null references clients on delete cascade,
  name        text not null,
  description text not null default '',
  category    text not null default '',
  price_cents int check (price_cents is null or price_cents >= 0),
  available   boolean not null default true,
  updated_at  timestamptz not null default now()
);
create index if not exists catalog_client_idx on catalog_items (client_id);

create table if not exists leads (
  id            uuid primary key default gen_random_uuid(),
  business_name text not null,
  contact_name  text not null,
  phone         text not null,
  email         text not null default '',
  city          text not null default '',
  industry      text not null default '',
  answers       jsonb not null default '{}',
  score         int not null default 0 check (score between 0 and 100),
  status        text not null default 'new' check (status in ('new','contacted','won','lost')),
  lang          text not null default 'es' check (lang in ('es','en','pt')),
  created_at    timestamptz not null default now()
);

-- Email sign-in: one-time codes (stored hashed) and sessions (token stored hashed).
create table if not exists login_codes (
  email      text primary key,
  code_hash  text not null,
  attempts   int  not null default 0,
  expires_at timestamptz not null
);

create table if not exists sessions (
  token_hash text primary key,
  email      text not null,
  role       text not null check (role in ('admin','client')),
  client_id  uuid references clients on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists sessions_expiry_idx on sessions (expires_at);

-- Fixed-window counters that slow down brute force and spam (sign-in codes, free check-up).
create table if not exists rate_limits (
  key      text primary key,
  hits     int not null default 0,
  reset_at timestamptz not null
);
create index if not exists rate_limits_reset_idx on rate_limits (reset_at);

-- Public copies of files already moved to the private store, kept here until their deletion succeeds.
create table if not exists public_blobs_to_delete (url text primary key);
