"use client";

import { LANGS, useI18n } from "@/lib/i18n";
import { cx } from "./ui";

export function LangSwitch({ className }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="group" aria-label={t.common.language} className={cx("inline-flex rounded-full border border-line bg-white p-0.5 text-xs font-semibold", className)}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={cx("h-8 min-w-9 rounded-full px-2 uppercase transition", lang === l ? "bg-night text-white" : "text-mute hover:text-ink")}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
