"use client";
/* eslint-disable @next/next/no-img-element */
import { cx } from "./ui";
import { SITE_URL } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";

export function Logo({ dark = false, className }: { dark?: boolean; className?: string }) {
  return <img src={dark ? "/brand/logo-dark.svg" : "/brand/logo-light.svg"} alt="Rimai Labs" width={160} height={29} className={cx("h-7 w-auto", className)} />;
}

/** The logo, linking to the official Rimai Labs site in the current language. */
export function SiteLogo({ className, linkClassName }: { className?: string; linkClassName?: string }) {
  const { lang } = useI18n();
  const href = lang === "es" ? SITE_URL : `${SITE_URL}/${lang}`;
  return (
    <a href={href} className={cx("inline-flex rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint", linkClassName)} aria-label="Rimai Labs">
      <Logo className={className} />
    </a>
  );
}
