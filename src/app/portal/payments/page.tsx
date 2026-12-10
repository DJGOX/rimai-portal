"use client";

import { IconCheckCircle, IconClock, IconWhatsApp } from "@/components/icons";
import { Badge, Card, LinkButton, PageHeader } from "@/components/ui";
import { money, PACKAGES, whatsappLink } from "@/lib/domain";
import { fill, LOCALES, useI18n } from "@/lib/i18n";
import { usePortal } from "../portal-context";

export default function PaymentsPage() {
  const { t, lang, fmtDate } = useI18n();
  const { bundle } = usePortal();
  const { payments, client } = bundle;
  const fmt = (c: number) => money(c, LOCALES[lang]);
  const total = payments.reduce((s, p) => s + p.amountCents, 0);
  const paid = payments.filter((p) => p.status === "paid").reduce((s, p) => s + p.amountCents, 0);
  const pct = total ? Math.round((paid / total) * 100) : 0;
  const pkg = PACKAGES[client.packageId];

  return (
    <div className="w-full">
      <PageHeader title={t.payments.title} lead={t.payments.lead} />

      <Card tone="dark">
        <p className="text-sm text-white/60">{t.payments.total}</p>
        <p className="mt-1 text-4xl font-semibold tracking-tight">{fmt(total)}</p>
        <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-mint to-teal transition-all duration-1000" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-3 flex justify-between text-sm">
          <span>
            <span className="text-white/60">{t.payments.paid}</span> {fmt(paid)}
          </span>
          <span>
            <span className="text-white/60">{t.payments.remaining}</span> {fmt(total - paid)}
          </span>
        </div>
      </Card>

      <ul className="mt-6 grid gap-3 xl:grid-cols-2">
        {payments.map((p) => (
          <li key={p.id}>
            <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <span className={`grid size-11 shrink-0 place-items-center rounded-full ${p.status === "paid" ? "bg-mint/15 text-teal" : "bg-amber-soft text-amber"}`}>
                  {p.status === "paid" ? <IconCheckCircle /> : <IconClock />}
                </span>
                <div>
                  <p className="font-semibold">
                    {/^\d+\/\d+$/.test(p.label) ? `${t.payments.installment} ${p.label}` : p.label}
                  </p>
                  <p className="text-sm text-mute">
                    {p.status === "paid" ? `${t.payments.paidOn} ${fmtDate(p.paidAt)}` : p.dueDate ? `${t.payments.dueOn} ${fmtDate(p.dueDate)}` : t.payments.statusPending}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <span className="text-xl font-semibold">{fmt(p.amountCents)}</span>
                {p.status === "paid" ? (
                  <Badge tone="teal">{t.payments.statusPaid}</Badge>
                ) : (
                  <LinkButton
                    href={whatsappLink(fill(t.payments.waMessage, { label: p.label, business: client.businessName, amount: fmt(p.amountCents) }))}
                    target="_blank"
                    rel="noopener"
                    className="h-10 bg-[#25D366] px-4 text-sm text-white hover:bg-[#1fb855]"
                  >
                    <IconWhatsApp className="size-5" /> {t.payments.payNow}
                  </LinkButton>
                )}
              </div>
            </Card>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-mute">{t.payments.payHint}</p>

      <Card className="mt-6 flex items-center justify-between gap-4">
        <div>
          <p className="font-semibold">
            {t.payments.monthly} · {pkg.name}
          </p>
          <p className="text-sm text-mute">{t.payments.monthlyHint}</p>
        </div>
        <p className="text-lg font-semibold whitespace-nowrap">{fmt(pkg.monthlyCents)}{t.payments.perMonth}</p>
      </Card>
    </div>
  );
}
