"use client";

import Link from "next/link";
import { use, useState } from "react";
import { IconBack, IconExternal, IconPlus, IconWhatsApp } from "@/components/icons";
import { ApprovalList } from "@/components/project/approvals";
import { CatalogEditor } from "@/components/project/catalog";
import { FileManager } from "@/components/project/files";
import { progressOf, useBundle } from "@/components/project/use-bundle";
import { useToast } from "@/components/toast";
import { Badge, Button, Card, cx, Empty, Field, Input, LinkButton, Select, Spinner, Textarea } from "@/components/ui";
import { api } from "@/lib/data";
import { money } from "@/lib/domain";
import { LOCALES, useI18n } from "@/lib/i18n";
import type { ProjectBundle, ProjectStatus, Stage, StageStatus } from "@/lib/types";

type Tab = "progress" | "approvals" | "files" | "payments" | "catalog";

function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function ProjectSettings({ b, reload }: { b: ProjectBundle; reload: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const [title, setTitle] = useState(b.project.title);
  const [status, setStatus] = useState<ProjectStatus>(b.project.status);
  const [siteUrl, setSiteUrl] = useState(b.project.siteUrl);
  const [dueDate, setDueDate] = useState(b.project.dueDate ?? "");
  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.updateProject(b.project.id, { title, status, siteUrl: siteUrl.trim(), dueDate: dueDate || null });
      toast(t.common.saved);
      reload();
    } catch {
      toast(t.common.error, "error");
    }
  }
  return (
    <Card>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <Field label={t.admin.projectTitle}>
          <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label={t.admin.status}>
          <Select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}>
            {(["active", "paused", "done"] as const).map((s) => (
              <option key={s} value={s}>
                {t.projectStatus[s]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.admin.siteUrl} hint={t.common.optional}>
          <Input type="url" placeholder="https://" value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} />
        </Field>
        <Field label={t.admin.dueDate} hint={t.common.optional}>
          <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </Field>
        <Button className="justify-self-start">{t.common.save}</Button>
      </form>
    </Card>
  );
}

function StageRow({ s, reload }: { s: Stage; reload: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const [note, setNote] = useState(s.note);
  const set = async (patch: { status?: StageStatus; note?: string }) => {
    try {
      await api.updateStage(s.id, patch);
      reload();
    } catch {
      toast(t.common.error, "error");
    }
  };
  const opts: { v: StageStatus; label: string }[] = [
    { v: "pending", label: t.admin.markPending },
    { v: "in_progress", label: t.admin.markInProgress },
    { v: "done", label: t.admin.markDone },
  ];
  return (
    <Card as="li" className="p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-medium">
          <span className="mr-2 text-mute">{s.position + 1}.</span>
          {t.stages[s.key]}
        </p>
        <div className="inline-flex rounded-full bg-paper p-1" role="group">
          {opts.map((o) => (
            <button
              key={o.v}
              onClick={() => set({ status: o.v })}
              aria-pressed={s.status === o.v}
              className={cx(
                "h-8 rounded-full px-3 text-xs font-medium transition",
                s.status === o.v ? (o.v === "done" ? "bg-teal text-white" : o.v === "in_progress" ? "bg-night text-white" : "bg-white text-ink shadow") : "text-mute",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <Input className="h-10 text-sm" placeholder={t.admin.stageNote} value={note} onChange={(e) => setNote(e.target.value)} />
        {note !== s.note && (
          <Button size="sm" className="h-10" onClick={() => set({ note })}>
            {t.common.save}
          </Button>
        )}
      </div>
    </Card>
  );
}

function NewApproval({ projectId, reload }: { projectId: string; reload: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ title: "", description: "", link: "" });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.createApproval(projectId, { ...v, link: v.link.trim() });
      setV({ title: "", description: "", link: "" });
      setOpen(false);
      reload();
    } catch {
      toast(t.common.error, "error");
    }
  }
  if (!open)
    return (
      <Button onClick={() => setOpen(true)} className="justify-self-start">
        <IconPlus className="size-5" /> {t.admin.newApproval}
      </Button>
    );
  return (
    <Card>
      <form onSubmit={submit} className="grid gap-4">
        <Field label={t.admin.approvalTitle}>
          <Input required value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
        </Field>
        <Field label={t.admin.approvalDesc} hint={t.common.optional}>
          <Textarea value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
        </Field>
        <Field label={t.admin.approvalLink} hint={t.common.optional}>
          <Input type="url" placeholder="https://" value={v.link} onChange={(e) => setV({ ...v, link: e.target.value })} />
        </Field>
        <div className="flex gap-2">
          <Button>{t.admin.send}</Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            {t.common.cancel}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function Payments({ b, reload }: { b: ProjectBundle; reload: () => void }) {
  const { t, lang, fmtDate } = useI18n();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ label: "", amount: "", dueDate: "" });
  const fmt = (c: number) => money(c, LOCALES[lang]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const n = parseFloat(v.amount.replace(",", "."));
    if (isNaN(n)) return;
    try {
      await api.createPayment(b.project.id, { label: v.label, amountCents: Math.round(n * 100), dueDate: v.dueDate || null });
      setV({ label: "", amount: "", dueDate: "" });
      setOpen(false);
      reload();
    } catch {
      toast(t.common.error, "error");
    }
  }
  async function toggle(id: string, paid: boolean) {
    await api.setPaymentStatus(id, paid ? "pending" : "paid");
    reload();
  }

  return (
    <div className="grid gap-3">
      {b.payments.length ? (
        <ul className="grid gap-3">
          {b.payments.map((p) => (
            <Card as="li" key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div>
                <p className="font-semibold">{/^\d+\/\d+$/.test(p.label) ? `${t.payments.installment} ${p.label}` : p.label}</p>
                <p className="text-sm text-mute">
                  {p.status === "paid" ? `${t.payments.paidOn} ${fmtDate(p.paidAt)}` : p.dueDate ? `${t.payments.dueOn} ${fmtDate(p.dueDate)}` : t.payments.statusPending}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-lg font-semibold">{fmt(p.amountCents)}</span>
                <Button size="sm" variant={p.status === "paid" ? "outline" : "primary"} onClick={() => toggle(p.id, p.status === "paid")}>
                  {p.status === "paid" ? t.admin.markUnpaid : t.admin.markPaid}
                </Button>
              </div>
            </Card>
          ))}
        </ul>
      ) : (
        <Empty>{t.common.none}</Empty>
      )}
      {open ? (
        <Card>
          <form onSubmit={add} className="grid gap-4 sm:grid-cols-3">
            <Field label={t.admin.label}>
              <Input required value={v.label} onChange={(e) => setV({ ...v, label: e.target.value })} />
            </Field>
            <Field label={t.admin.amount}>
              <Input required inputMode="decimal" value={v.amount} onChange={(e) => setV({ ...v, amount: e.target.value.replace(/[^\d.,]/g, "") })} />
            </Field>
            <Field label={t.payments.dueOn} hint={t.common.optional}>
              <Input type="date" value={v.dueDate} onChange={(e) => setV({ ...v, dueDate: e.target.value })} />
            </Field>
            <div className="flex gap-2 sm:col-span-3">
              <Button>{t.common.add}</Button>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                {t.common.cancel}
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <Button variant="outline" onClick={() => setOpen(true)} className="justify-self-start">
          <IconPlus className="size-5" /> {t.admin.newPayment}
        </Button>
      )}
    </div>
  );
}

export function ClientDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useI18n();
  const { bundle: b, loading, reload } = useBundle(id);
  const [tab, setTab] = useState<Tab>("progress");

  if (loading) return <Spinner label={t.common.loading} />;
  if (!b) return <Empty>{t.common.none}</Empty>;

  const pending = b.approvals.filter((a) => a.status === "pending").length;
  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: "progress", label: t.admin.stage },
    { id: "approvals", label: t.nav.approvals, badge: pending },
    { id: "files", label: t.nav.files, badge: b.files.length },
    { id: "payments", label: t.nav.payments },
    { id: "catalog", label: t.nav.catalog },
  ];
  const phone = b.client.phone.replace(/\D/g, "");

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/admin/clients" className="mb-4 inline-flex items-center gap-1.5 text-sm text-mute hover:text-ink">
        <IconBack className="size-4" /> {t.admin.clients}
      </Link>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[28px] leading-tight font-semibold tracking-tight sm:text-4xl">{b.client.businessName}</h1>
            <Badge tone="night">{t.packages[b.client.packageId]}</Badge>
          </div>
          <p className="mt-1 text-mute">
            {b.client.contactName} · {b.client.email}
            {b.client.city && ` · ${b.client.city}`}
          </p>
          <p className="mt-1 text-sm text-mute">
            {progressOf(b)}% · {t.projectStatus[b.project.status]}
            {b.project.siteUrl && (
              <a href={b.project.siteUrl} target="_blank" rel="noopener" className="ml-2 inline-flex items-center gap-1 text-teal">
                {t.portal.viewSite} <IconExternal className="size-3.5" />
              </a>
            )}
          </p>
        </div>
        {phone.length >= 10 && (
          <LinkButton href={`https://wa.me/${phone.length === 10 ? "1" + phone : phone}`} target="_blank" rel="noopener" className="bg-[#25D366] text-white hover:bg-[#1fb855]">
            <IconWhatsApp /> {t.common.whatsappShort}
          </LinkButton>
        )}
      </header>

      <div className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="inline-flex gap-1 rounded-full bg-paper p-1" role="tablist">
          {tabs.map((x) => (
            <button
              key={x.id}
              role="tab"
              aria-selected={tab === x.id}
              onClick={() => setTab(x.id)}
              className={cx("h-10 rounded-full px-4 text-sm font-medium whitespace-nowrap transition", tab === x.id ? "bg-white text-ink shadow" : "text-mute hover:text-ink")}
            >
              {x.label}
              {!!x.badge && <span className="ml-1.5 rounded-full bg-mint/25 px-1.5 text-xs text-teal-deep">{x.badge}</span>}
            </button>
          ))}
        </div>
      </div>

      <div key={tab} className="stagger grid gap-8">
        {tab === "progress" && (
          <>
            <Section title={t.admin.projectSettings}>
              <ProjectSettings b={b} reload={reload} />
            </Section>
            <Section title={t.portal.timeline}>
              <ul className="grid gap-3">
                {b.stages.map((s) => (
                  <StageRow key={s.id + s.status + s.note} s={s} reload={reload} />
                ))}
              </ul>
            </Section>
          </>
        )}
        {tab === "approvals" && (
          <Section title={t.nav.approvals}>
            <NewApproval projectId={b.project.id} reload={reload} />
            <ApprovalList approvals={b.approvals} canRespond={false} onChange={reload} />
          </Section>
        )}
        {tab === "files" && (
          <Section title={t.admin.files}>
            <FileManager projectId={b.project.id} files={b.files} by="admin" onChange={reload} />
          </Section>
        )}
        {tab === "payments" && (
          <Section title={t.nav.payments}>
            <Payments b={b} reload={reload} />
          </Section>
        )}
        {tab === "catalog" && (
          <Section title={t.admin.catalog}>
            <CatalogEditor clientId={b.client.id} />
          </Section>
        )}
      </div>
    </div>
  );
}
