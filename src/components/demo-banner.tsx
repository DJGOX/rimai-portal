"use client";

import { isDemo } from "@/lib/data";
import { resetDemo } from "@/lib/data/demo";
import { useI18n } from "@/lib/i18n";

export function DemoBanner() {
  const { t } = useI18n();
  if (!isDemo) return null;
  return (
    <div className="bg-night px-4 py-2 text-center text-xs text-white/80">
      {t.demo.banner}{" "}
      <button
        type="button"
        className="ml-1 font-semibold text-mint underline-offset-2 hover:underline"
        onClick={() => {
          resetDemo();
          location.reload();
        }}
      >
        {t.demo.reset}
      </button>
    </div>
  );
}
