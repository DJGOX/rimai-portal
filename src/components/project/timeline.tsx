"use client";

import { useI18n } from "@/lib/i18n";
import type { Stage } from "@/lib/types";
import { IconCheck } from "../icons";
import { cx } from "../ui";

export function Timeline({ stages }: { stages: Stage[] }) {
  const { t, fmtDate } = useI18n();
  return (
    <ol className="relative">
      {stages.map((s, i) => {
        const last = i === stages.length - 1;
        return (
          <li key={s.id} className="relative flex gap-4 pb-6 last:pb-0">
            {!last && (
              <span className={cx("absolute top-8 left-[15px] h-[calc(100%-2rem)] w-0.5", s.status === "done" ? "bg-teal" : "bg-line")} aria-hidden />
            )}
            <span
              className={cx(
                "relative z-10 grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold",
                s.status === "done" && "bg-teal text-white",
                s.status === "in_progress" && "bg-white text-teal ring-2 ring-teal",
                s.status === "pending" && "bg-paper text-mute",
              )}
            >
              {s.status === "done" ? <IconCheck className="size-4" /> : i + 1}
              {s.status === "in_progress" && <span className="absolute inset-0 animate-ping rounded-full ring-2 ring-mint/60" />}
            </span>
            <div className="min-w-0 pt-1">
              <p className={cx("font-medium", s.status === "pending" && "text-mute")}>{t.stages[s.key]}</p>
              <p className="text-sm text-mute">
                {t.stageStatus[s.status]}
                {s.doneAt && s.status === "done" && ` · ${fmtDate(s.doneAt)}`}
              </p>
              {s.note && <p className="mt-1.5 rounded-xl bg-paper px-3 py-2 text-sm">{s.note}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
