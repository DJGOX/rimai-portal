"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ComponentType, type ReactNode } from "react";
import { whatsappLink } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import type { Role } from "@/lib/types";
import { SiteLogo } from "./brand";
import { DemoBanner } from "./demo-banner";
import { IconLogout, IconWhatsApp } from "./icons";
import { LangSwitch } from "./lang-switch";
import { useSession } from "./session";
import { cx, LinkButton, Spinner } from "./ui";

export interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  badge?: number;
}

export function AppShell({ role, nav, children }: { role: Role; nav: NavItem[]; children: ReactNode }) {
  const { session, ready, signOut } = useSession();
  const { t } = useI18n();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace("/");
    else if (session.role !== role) router.replace(session.role === "admin" ? "/admin" : "/portal");
  }, [ready, session, role, router]);

  if (!ready || !session || session.role !== role) return <Spinner label={t.common.loading} />;

  if (role === "client" && !session.clientId) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
        <SiteLogo />
        <p className="text-lg">{t.login.noAccount}</p>
        <LinkButton href={whatsappLink(`${session.email}`)} target="_blank" rel="noopener">
          <IconWhatsApp /> {t.common.whatsapp}
        </LinkButton>
        <button className="text-sm text-mute underline" onClick={() => signOut()}>
          {t.common.signOut}
        </button>
      </main>
    );
  }

  const isActive = (href: string) => (href === nav[0].href ? path === href : path.startsWith(href));

  return (
    <div className="min-h-dvh bg-paper/60">
      <DemoBanner />
      <div className="flex">
        {/* sidebar: tablet landscape and up */}
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-white px-4 py-6 lg:flex">
          <SiteLogo className="h-8" linkClassName="self-start px-3" />
          <nav className="mt-10 flex flex-col gap-1">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={cx(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition",
                  isActive(n.href) ? "bg-night font-medium text-white" : "text-mute hover:bg-paper hover:text-ink",
                )}
              >
                <n.icon className="size-5" />
                <span className="flex-1">{n.label}</span>
                {!!n.badge && <span className="rounded-full bg-mint px-2 text-xs font-semibold text-night">{n.badge}</span>}
              </Link>
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-4 px-3">
            <LangSwitch className="self-start" />
            <div className="text-sm">
              <p className="truncate font-medium">{session.name}</p>
              <p className="truncate text-mute">{session.email}</p>
            </div>
            <button onClick={() => signOut()} className="flex items-center gap-2 text-sm text-mute hover:text-ink">
              <IconLogout className="size-4" /> {t.common.signOut}
            </button>
            {role === "client" && (
              <Link href="/borrar-cuenta" className="text-xs text-mute hover:text-ink">
                {t.account.delete}
              </Link>
            )}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* top bar: phone and portrait tablet */}
          <header className="glass sticky top-0 z-30 flex items-center justify-between border-b border-line/70 px-4 py-3 sm:px-6 lg:hidden">
            <SiteLogo className="h-6" />
            <div className="flex items-center gap-2">
              <LangSwitch />
              <button onClick={() => signOut()} aria-label={t.common.signOut} className="grid size-9 place-items-center rounded-full text-mute hover:bg-paper">
                <IconLogout className="size-5" />
              </button>
            </div>
          </header>
          <main className="stagger px-4 pt-6 pb-32 sm:px-8 sm:pt-10 lg:px-12 lg:pb-16">
            {children}
            {role === "client" && (
              <Link href="/borrar-cuenta" className="mt-10 block text-center text-xs text-mute lg:hidden">
                {t.account.delete}
              </Link>
            )}
          </main>
        </div>
      </div>

      {/* bottom tab bar */}
      <nav className="glass pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line/70 lg:hidden">
        <ul className="mx-auto flex max-w-2xl justify-around px-1 pt-1.5">
          {nav.map((n) => (
            <li key={n.href} className="flex-1">
              <Link
                href={n.href}
                className={cx("relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition", isActive(n.href) ? "text-teal" : "text-mute")}
              >
                <n.icon className="size-6" />
                {n.label}
                {!!n.badge && <span className="absolute top-0.5 right-[calc(50%-20px)] size-2.5 rounded-full bg-rose ring-2 ring-white" />}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
