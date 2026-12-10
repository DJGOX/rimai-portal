"use client";

import type { ReactNode } from "react";
import { IconCard, IconCheckCircle, IconHome, IconImage, IconTag, IconWhatsApp } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { useI18n } from "@/lib/i18n";
import { WHATSAPP_NUMBER } from "@/lib/domain";
import { PortalData } from "./portal-context";

export function PortalShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const nav = [
    { href: "/portal", label: t.nav.home, icon: IconHome },
    { href: "/portal/approvals", label: t.nav.approvals, icon: IconCheckCircle },
    { href: "/portal/files", label: t.nav.files, icon: IconImage },
    { href: "/portal/payments", label: t.nav.payments, icon: IconCard },
    { href: "/portal/catalog", label: t.nav.catalog, icon: IconTag },
  ];
  return (
    <AppShell role="client" nav={nav}>
      <PortalData>{children}</PortalData>
      <a
        href={`https://wa.me/${WHATSAPP_NUMBER}`}
        target="_blank"
        rel="noopener"
        aria-label={t.common.whatsapp}
        className="fixed right-4 bottom-24 z-40 grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[var(--shadow-lift)] transition hover:scale-105 lg:right-8 lg:bottom-8"
      >
        <IconWhatsApp className="size-7" />
      </a>
    </AppShell>
  );
}
