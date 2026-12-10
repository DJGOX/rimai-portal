"use client";

import Link from "next/link";
import { IconArrow } from "@/components/icons";
import { Badge, Card, Empty, PageHeader, Spinner } from "@/components/ui";
import { money } from "@/lib/domain";
import { LOCALES, useI18n } from "@/lib/i18n";
import { useOverview } from "./use-overview";

export default function AdminHome() {
  const { t, lang, fmtDate } = useI18n();
  const { data } = useOverview();
  if (!data) return <Spinner label={t.common.loading} />;

  const active = data.projects.filter((p) => p.status === "active");
  const pendingApprovals = data.approvals.filter((a) => a.status === "pending");
  const toCollect = data.payments.filter((p) => p.status === "pending").reduce((s, p) => s + p.amountCents, 0);
  const newLeads = data.leads.filter((l) => l.status === "new");

  const kpis = [
    { label: t.admin.activeProjects, value: String(active.length), href: "/admin/clients" },
    { label: t.admin.pendingApprovals, value: String(pendingApprovals.length), href: "/admin/clients" },
    { label: t.admin.toCollect, value: money(toCollect, LOCALES[lang]), href: "/admin/clients" },
    { label: t.admin.newLeads, value: String(newLeads.length), href: "/admin/leads" },
  ];

  const rows = data.projects
    .map((p) => {
      const client = data.clients.find((c) => c.id === p.clientId);
      const st = data.stages.filter((s) => s.projectId === p.id);
      const cur = st.find((s) => s.status === "in_progress") ?? st.find((s) => s.status === "pending");
      const done = st.filter((s) => s.status === "done").length;
      return { p, client, cur, pct: st.length ? Math.round((done / st.length) * 100) : 0, waiting: data.approvals.filter((a) => a.projectId === p.id && a.status === "pending").length };
    })
    .filter((r) => r.client)
    .sort((a, b) => Number(b.p.status === "active") - Number(a.p.status === "active"));

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={t.admin.title} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className="group">
            <Card className="h-full transition group-hover:shadow-[var(--shadow-lift)]">
              <p className="text-sm text-mute">{k.label}</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{k.value}</p>
            </Card>
          </Link>
        ))}
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold tracking-wide text-mute uppercase">{t.admin.clients}</h2>
        {rows.length ? (
          <ul className="grid gap-3">
            {rows.map(({ p, client, cur, pct, waiting }) => (
              <li key={p.id}>
                <Link href={`/admin/clients/${client!.id}`} className="group block">
                  <Card className="flex flex-col gap-3 transition group-hover:shadow-[var(--shadow-lift)] sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{client!.businessName}</p>
                      <p className="truncate text-sm text-mute">
                        {p.title} · {t.packages[client!.packageId]}
                        {p.dueDate && ` · ${fmtDate(p.dueDate)}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {waiting > 0 && <Badge tone="amber">{waiting} {t.approvals.pending.toLowerCase()}</Badge>}
                      <Badge tone={p.status === "active" ? "teal" : "mute"}>{p.status === "active" && cur ? t.stages[cur.key] : t.projectStatus[p.status]}</Badge>
                      <div className="flex w-28 items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                          <div className="h-full rounded-full bg-teal" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-mute">{pct}%</span>
                      </div>
                      <IconArrow className="hidden size-5 text-mute transition group-hover:translate-x-1 group-hover:text-teal sm:block" />
                    </div>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>{t.admin.noClients}</Empty>
        )}
      </section>
    </div>
  );
}
