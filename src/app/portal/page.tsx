"use client";

import Link from "next/link";
import { IconArrow, IconCheckCircle, IconClock, IconExternal, IconUpload, IconWhatsApp } from "@/components/icons";
import { progressOf } from "@/components/project/use-bundle";
import { Timeline } from "@/components/project/timeline";
import { Badge, Card, LinkButton, ProgressRing } from "@/components/ui";
import { money, whatsappLink } from "@/lib/domain";
import { fill, LOCALES, useI18n } from "@/lib/i18n";
import { usePortal } from "./portal-context";

export default function PortalHome() {
  const { t, lang, fmtDate } = useI18n();
  const { bundle } = usePortal();
  const { client, project, stages, approvals, payments } = bundle;
  const pct = progressOf(bundle);
  const current = stages.find((s) => s.status === "in_progress") ?? stages.find((s) => s.status === "pending");
  const pending = approvals.filter((a) => a.status === "pending");
  const nextPay = payments.find((p) => p.status === "pending");
  const first = client.contactName.split(" ")[0];

  return (
    <div className="stagger mx-auto max-w-5xl">
      <header className="mb-8">
        <p className="text-mute">{client.businessName}</p>
        <h1 className="text-[32px] leading-tight font-semibold tracking-tight sm:text-5xl">
          {t.portal.hello}, {first}
        </h1>
      </header>

      <div className="grid items-start gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Card className="flex items-center gap-6 md:col-span-2 xl:col-span-2">
          <div className="relative shrink-0">
            <ProgressRing value={pct} />
            <span className="absolute inset-0 grid place-items-center text-3xl font-semibold">{pct}%</span>
          </div>
          <div className="min-w-0">
            <p className="text-sm text-mute">{t.portal.progress}</p>
            <p className="mt-1 text-lg font-semibold">{project.title}</p>
            {current && (
              <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-mute">{t.portal.currentStage}:</span>
                <Badge tone="teal">{t.stages[current.key]}</Badge>
              </p>
            )}
            {project.dueDate && (
              <p className="mt-2 flex items-center gap-1.5 text-sm text-mute">
                <IconClock className="size-4" /> {t.portal.due}: {fmtDate(project.dueDate)}
              </p>
            )}
            {project.siteUrl && (
              <a href={project.siteUrl} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-teal">
                {t.portal.viewSite} <IconExternal className="size-4" />
              </a>
            )}
          </div>
        </Card>

        <Card className={pending.length ? "ring-2 ring-amber/25" : ""}>
          <p className="text-sm text-mute">{t.portal.pendingApprovals}</p>
          {pending.length ? (
            <>
              <p className="mt-1 text-4xl font-semibold">{pending.length}</p>
              <p className="mt-1 text-sm">{t.portal.pendingApprovalsHint}</p>
              <Link href="/portal/approvals" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal">
                {t.approvals.title} <IconArrow className="size-4" />
              </Link>
            </>
          ) : (
            <p className="mt-3 flex items-center gap-2 font-medium">
              <IconCheckCircle className="size-5 text-teal" /> {t.portal.nothingPending}
            </p>
          )}
        </Card>

        <Card>
          <h2 className="mb-5 font-semibold">{t.portal.timeline}</h2>
          <Timeline stages={stages} />
        </Card>

        <div className="grid content-start gap-4 sm:gap-5 xl:col-span-2 xl:grid-cols-2">
          <Card>
            <p className="text-sm text-mute">{t.portal.nextPayment}</p>
            {nextPay ? (
              <>
                <p className="mt-1 text-3xl font-semibold">{money(nextPay.amountCents, LOCALES[lang])}</p>
                <p className="mt-1 text-sm text-mute">
                  {t.payments.installment} {nextPay.label}
                  {nextPay.dueDate && ` · ${t.payments.dueOn} ${fmtDate(nextPay.dueDate)}`}
                </p>
                <Link href="/portal/payments" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal">
                  {t.nav.payments} <IconArrow className="size-4" />
                </Link>
              </>
            ) : (
              <p className="mt-3 flex items-center gap-2 font-medium">
                <IconCheckCircle className="size-5 text-teal" /> {t.portal.allPaid}
              </p>
            )}
          </Card>

          <Link href="/portal/files" className="group block">
            <Card tone="dark" className="h-full transition group-hover:shadow-[var(--shadow-lift)]">
              <IconUpload className="size-7 text-mint" />
              <p className="mt-4 text-lg font-semibold">{t.portal.sendPhotos}</p>
              <p className="mt-1 text-sm text-white/70">{t.portal.sendPhotosHint}</p>
            </Card>
          </Link>

          <Card className="xl:col-span-2">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-medium">{t.portal.help}</p>
              <LinkButton
                href={whatsappLink(fill(t.portal.waMessage, { name: first, business: client.businessName }))}
                target="_blank"
                rel="noopener"
                className="bg-[#25D366] text-white hover:bg-[#1fb855]"
              >
                <IconWhatsApp /> {t.common.whatsappShort}
              </LinkButton>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
