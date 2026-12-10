"use client";

import { LANGS, useI18n } from "@/lib/i18n";
import { Flag, LANG_NAMES } from "./flags";
import { cx } from "./ui";

export function LangSwitch({ className }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="group" aria-label={t.common.language} className={cx("inline-flex rounded-full border border-line bg-white p-0.5", className)}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          aria-label={LANG_NAMES[l]}
          title={LANG_NAMES[l]}
          className={cx("grid h-8 w-10 place-items-center rounded-full transition", lang === l ? "bg-mint/25" : "opacity-55 grayscale-[.3] hover:opacity-100 hover:grayscale-0")}
        >
          <Flag lang={l} className="h-[15px] w-[22px]" />
        </button>
      ))}
    </div>
  );
}
