"use client";

import { Flag, FLAG_EMOJI, LANG_NAMES } from "@/components/flags";
import Link from "next/link";
import { useEffect, useState } from "react";
import { IconArrow, IconPlus } from "@/components/icons";
import { useToast } from "@/components/toast";
import { Badge, Button, Card, Empty, Field, Input, PageHeader, Select, Spinner } from "@/components/ui";
import { api } from "@/lib/data";
import { money, PACKAGES } from "@/lib/domain";
import { LANGS, LOCALES, useI18n } from "@/lib/i18n";
import type { Client, NewClientInput } from "@/lib/types";

const empty: NewClientInput = {
  businessName: "",
  contactName: "",
  email: "",
  phone: "",
  city: "",
  industry: "",
  lang: "es",
  packageId: "plus",
  plan: "half",
  projectTitle: "",
};

function NewClientForm({ onDone }: { onDone: () => void }) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const [v, setV] = useState(empty);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof NewClientInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createClient(v);
      toast(t.admin.created);
      onDone();
    } catch {
      toast(t.common.error, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label={t.admin.business}>
          <Input required value={v.businessName} onChange={set("businessName")} />
        </Field>
        <Field label={t.admin.contact}>
          <Input required value={v.contactName} onChange={set("contactName")} />
        </Field>
        <Field label={t.admin.email}>
          <Input required type="email" value={v.email} onChange={set("email")} />
        </Field>
        <Field label={t.admin.phone}>
          <Input type="tel" value={v.phone} onChange={set("phone")} />
        </Field>
        <Field label={t.admin.city}>
          <Input value={v.city} onChange={set("city")} />
        </Field>
        <Field label={t.admin.industry}>
          <Input value={v.industry} onChange={set("industry")} />
        </Field>
        <Field label={t.admin.projectTitle}>
          <Input required value={v.projectTitle} placeholder={t.admin.projectTitlePlaceholder} onChange={set("projectTitle")} />
        </Field>
        <Field label={t.admin.lang}>
          <Select value={v.lang} onChange={set("lang")}>
            {LANGS.map((l) => (
              <option key={l} value={l}>
                {FLAG_EMOJI[l]} {LANG_NAMES[l]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.admin.package}>
          <Select value={v.packageId} onChange={set("packageId")}>
            {(Object.keys(PACKAGES) as (keyof typeof PACKAGES)[]).map((k) => (
              <option key={k} value={k}>
                {PACKAGES[k].name} · {money(PACKAGES[k].oneTimeCents, LOCALES[lang])} + {money(PACKAGES[k].monthlyCents, LOCALES[lang])}
                {t.payments.perMonth}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.admin.plan}>
          <Select value={v.plan} onChange={set("plan")}>
            <option value="half">{t.admin.planHalf}</option>
            <option value="thirds">{t.admin.planThirds}</option>
          </Select>
        </Field>
        <div className="flex gap-2 sm:col-span-2">
          <Button disabled={busy}>{busy ? t.admin.creating : t.admin.create}</Button>
          <Button type="button" variant="ghost" onClick={onDone}>
            {t.common.cancel}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function ClientsPage() {
  const { t, fmtDate } = useI18n();
  const [clients, setClients] = useState<Client[] | null>(null);
  const [adding, setAdding] = useState(false);
  const load = () => api.listClients().then(setClients);
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="w-full">
      <PageHeader
        title={t.admin.clients}
        action={
          !adding && (
            <Button onClick={() => setAdding(true)}>
              <IconPlus className="size-5" /> {t.admin.newClient}
            </Button>
          )
        }
      />
      {adding && (
        <div className="mb-6">
          <NewClientForm
            onDone={() => {
              setAdding(false);
              load();
            }}
          />
        </div>
      )}
      {!clients ? (
        <Spinner label={t.common.loading} />
      ) : clients.length ? (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {clients.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/clients/${c.id}`} className="group block h-full">
                <Card className="h-full transition group-hover:shadow-[var(--shadow-lift)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold">{c.businessName}</p>
                      <p className="truncate text-sm text-mute">
                        {c.contactName} · {c.email}
                      </p>
                    </div>
                    <Badge tone="night">{t.packages[c.packageId]}</Badge>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-sm text-mute">
                    <span>
                      {c.city} · <Flag lang={c.lang} className="inline h-[12px] w-[18px] align-[-1px]" /> · {fmtDate(c.createdAt)}
                    </span>
                    <IconArrow className="size-5 transition group-hover:translate-x-1 group-hover:text-teal" />
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>{t.admin.noClients}</Empty>
      )}
    </div>
  );
}
