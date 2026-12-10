"use client";

import type { ReactNode } from "react";
import { IconGrid, IconInbox, IconUsers } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { useI18n } from "@/lib/i18n";

export function AdminShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const nav = [
    { href: "/admin", label: t.nav.dashboard, icon: IconGrid },
    { href: "/admin/clients", label: t.nav.clients, icon: IconUsers },
    { href: "/admin/leads", label: t.nav.leads, icon: IconInbox },
  ];
  return (
    <AppShell role="admin" nav={nav}>
      {children}
    </AppShell>
  );
}
