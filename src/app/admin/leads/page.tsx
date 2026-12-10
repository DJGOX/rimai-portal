"use client";

import { Flag } from "@/components/flags";
import { useEffect, useState } from "react";
import { IconWhatsApp } from "@/components/icons";
import { Badge, Card, Empty, LinkButton, PageHeader, Select, Spinner } from "@/components/ui";
import { api } from "@/lib/data";
import { DIAGNOSIS_ITEMS } from "@/lib/domain";
import { fill, useI18n } from "@/lib/i18n";
import type { Lead, LeadStatus } from "@/lib/types";

function waTo(phone: string) {
  const d = phone.replace(/\D/g, "");
  return d.length === 10 ? "1" + d : d;
}

export default function LeadsPage() {
  const { t, fmtDate } = useI18n();
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const load = () => api.listLeads().then(setLeads);
  useEffect(() => {
    load();
  }, []);

  async function setStatus(id: string, s: LeadStatus) {
    await api.setLeadStatus(id, s);
    load();
  }

  return (
    <div className="w-full">
      <PageHeader title={t.admin.leadsTitle} lead={t.admin.leadsLead} />
      {!leads ? (
        <Spinner label={t.common.loading} />
      ) : leads.length ? (
        <ul className="grid gap-4 xl:grid-cols-2">
          {leads.map((l) => {
            const missing = DIAGNOSIS_ITEMS.filter((i) => !l.answers[i.key]);
            const tone = l.score < 40 ? "rose" : l.score < 75 ? "amber" : "teal";
            return (
              <Card as="li" key={l.id}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-lg font-semibold">{l.businessName}</p>
                      <Badge tone={tone}>
                        {t.admin.score} {l.score}/100
                      </Badge>
                      <Flag lang={l.lang} className="h-[14px] w-[21px]" />
                    </div>
                    <p className="mt-1 text-sm text-mute">
                      {l.contactName} · {l.phone}
                      {l.email && ` · ${l.email}`}
                    </p>
                    <p className="text-sm text-mute">
                      {[l.industry, l.city, fmtDate(l.createdAt)].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select className="h-10 w-40 text-sm" value={l.status} onChange={(e) => setStatus(l.id, e.target.value as LeadStatus)} aria-label={t.admin.status}>
                      {(["new", "contacted", "won", "lost"] as const).map((s) => (
                        <option key={s} value={s}>
                          {t.admin.leadStatus[s]}
                        </option>
                      ))}
                    </Select>
                    <LinkButton
                      href={`https://wa.me/${waTo(l.phone)}?text=${encodeURIComponent(fill(t.admin.leadWa, { name: l.contactName.split(" ")[0], business: l.businessName }))}`}
                      target="_blank"
                      rel="noopener"
                      onClick={() => l.status === "new" && setStatus(l.id, "contacted")}
                      className="h-10 bg-[#25D366] px-4 text-sm text-white hover:bg-[#1fb855]"
                    >
                      <IconWhatsApp className="size-5" /> {t.admin.contactLead}
                    </LinkButton>
                  </div>
                </div>
                {!!missing.length && (
                  <div className="mt-4 border-t border-line pt-4">
                    <p className="mb-2 text-sm font-medium">{t.admin.missing}</p>
                    <ul className="flex flex-wrap gap-2">
                      {missing.map((m) => (
                        <li key={m.key}>
                          <Badge tone="amber">{t.diagnosis.short[m.key]}</Badge>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Card>
            );
          })}
        </ul>
      ) : (
        <Empty>{t.admin.noLeads}</Empty>
      )}
    </div>
  );
}
