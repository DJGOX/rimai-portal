"use client";

import { useState } from "react";
import { api } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import type { Approval } from "@/lib/types";
import { IconCheckCircle, IconExternal } from "../icons";
import { useToast } from "../toast";
import { Badge, Button, Card, Empty, Textarea } from "../ui";

function ApprovalCard({ a, canRespond, onChange }: { a: Approval; canRespond: boolean; onChange: () => void }) {
  const { t, fmtDate } = useI18n();
  const toast = useToast();
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function respond(status: "approved" | "changes") {
    if (status === "changes" && !feedback.trim()) {
      setErr(t.approvals.feedbackRequired);
      return;
    }
    setBusy(true);
    try {
      await api.respondApproval(a.id, status, feedback.trim());
      toast(t.approvals.thanks);
      onChange();
    } catch {
      toast(t.common.error, "error");
    } finally {
      setBusy(false);
    }
  }

  const pending = a.status === "pending";
  return (
    <Card as="article" className={pending ? "ring-2 ring-mint/40" : ""}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="text-lg font-semibold">{a.title}</h3>
        {a.status === "approved" && <Badge tone="teal">{t.approvals.approved}</Badge>}
        {a.status === "changes" && <Badge tone="amber">{t.approvals.changes}</Badge>}
        {pending && <Badge tone="night">{t.approvals.pending}</Badge>}
      </div>
      {a.description && <p className="mt-2 whitespace-pre-line text-mute">{a.description}</p>}
      {a.link && (
        <a href={a.link} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1.5 font-medium text-teal">
          {t.approvals.preview} <IconExternal className="size-4" />
        </a>
      )}
      <p className="mt-3 text-xs text-mute">
        {t.approvals.sentOn} {fmtDate(a.createdAt)}
        {a.respondedAt && ` · ${t.approvals.answeredOn} ${fmtDate(a.respondedAt)}`}
      </p>
      {a.feedback && <p className="mt-3 rounded-xl bg-paper px-4 py-3 text-sm">“{a.feedback}”</p>}

      {pending && canRespond && (
        <div className="mt-5 grid gap-3 border-t border-line pt-5">
          <label className="text-sm font-medium" htmlFor={`fb-${a.id}`}>
            {t.approvals.feedback}
          </label>
          <Textarea
            id={`fb-${a.id}`}
            value={feedback}
            placeholder={t.approvals.feedbackPlaceholder}
            onChange={(e) => {
              setFeedback(e.target.value);
              setErr("");
            }}
          />
          {err && <p className="text-sm text-rose">{err}</p>}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button disabled={busy} onClick={() => respond("approved")} className="sm:flex-1">
              <IconCheckCircle className="size-5" /> {t.approvals.approve}
            </Button>
            <Button disabled={busy} variant="outline" onClick={() => respond("changes")} className="sm:flex-1">
              {t.approvals.requestChanges}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

export function ApprovalList({ approvals, canRespond, onChange }: { approvals: Approval[]; canRespond: boolean; onChange: () => void }) {
  const { t } = useI18n();
  const pending = approvals.filter((a) => a.status === "pending");
  const done = approvals.filter((a) => a.status !== "pending");
  if (!approvals.length) return <Empty>{t.common.none}</Empty>;
  return (
    <div className="grid gap-8">
      {!!pending.length && (
        <section className="grid items-start gap-4 xl:grid-cols-2 xl:[&>h2]:col-span-2">
          <h2 className="text-sm font-semibold tracking-wide text-mute uppercase">{t.approvals.pending}</h2>
          {pending.map((a) => (
            <ApprovalCard key={a.id} a={a} canRespond={canRespond} onChange={onChange} />
          ))}
        </section>
      )}
      {!!done.length && (
        <section className="grid items-start gap-4 xl:grid-cols-2 xl:[&>h2]:col-span-2">
          <h2 className="text-sm font-semibold tracking-wide text-mute uppercase">{t.approvals.history}</h2>
          {done.map((a) => (
            <ApprovalCard key={a.id} a={a} canRespond={false} onChange={onChange} />
          ))}
        </section>
      )}
    </div>
  );
}
