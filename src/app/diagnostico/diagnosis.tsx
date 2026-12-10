"use client";

import Link from "next/link";
import { useState } from "react";
import { Logo } from "@/components/brand";
import { DemoBanner } from "@/components/demo-banner";
import { IconArrow, IconBack, IconCheck, IconCheckCircle, IconWhatsApp } from "@/components/icons";
import { LangSwitch } from "@/components/lang-switch";
import { Button, Card, cx, Field, Input, LinkButton, ProgressRing } from "@/components/ui";
import { api } from "@/lib/data";
import { DIAGNOSIS_ITEMS, diagnosisScore, SITE_URL, whatsappLink } from "@/lib/domain";
import { fill, useI18n } from "@/lib/i18n";

type Answer = "yes" | "no" | "unsure";
type Step = "intro" | "quiz" | "result" | "sent";

export function Diagnosis() {
  const { t, lang } = useI18n();
  const d = t.diagnosis;
  const [step, setStep] = useState<Step>("intro");
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [form, setForm] = useState({ businessName: "", contactName: "", phone: "", email: "", city: "", industry: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const bools = Object.fromEntries(DIAGNOSIS_ITEMS.map((it) => [it.key, answers[it.key] === "yes"]));
  const score = diagnosisScore(bools);
  const missing = DIAGNOSIS_ITEMS.filter((it) => answers[it.key] !== "yes");
  const have = DIAGNOSIS_ITEMS.filter((it) => answers[it.key] === "yes");
  const level = score < 40 ? "low" : score < 75 ? "mid" : "high";

  function answer(a: Answer) {
    const key = DIAGNOSIS_ITEMS[i].key;
    setAnswers((prev) => ({ ...prev, [key]: a }));
    if (i < DIAGNOSIS_ITEMS.length - 1) setI(i + 1);
    else setStep("result");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.businessName.trim() || !form.contactName.trim() || form.phone.replace(/\D/g, "").length < 7) {
      setError(d.required);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api.createLead({ ...form, email: form.email.trim(), answers: bools, score, lang });
      setStep("sent");
    } catch {
      setError(t.common.error);
    } finally {
      setBusy(false);
    }
  }

  const wa = whatsappLink(fill(d.waMessage, { business: form.businessName || "—", score }));
  const q = DIAGNOSIS_ITEMS[i];

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-white via-white to-paper">
      <DemoBanner />
      <header className="flex items-center justify-between px-5 py-5 sm:px-10">
        <a href={SITE_URL}>
          <Logo className="h-7 sm:h-8" />
        </a>
        <LangSwitch />
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pt-6 pb-20 sm:pt-12">
        {step === "intro" && (
          <section className="stagger text-center">
            <p className="text-sm font-semibold tracking-wide text-teal uppercase">{d.eyebrow}</p>
            <h1 className="mt-3 text-[38px] leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">{d.title}</h1>
            <p className="mx-auto mt-5 max-w-lg text-lg text-mute">{d.lead}</p>
            <div>
              <Button size="lg" className="mt-9" onClick={() => setStep("quiz")}>
                {d.start} <IconArrow className="size-5" />
              </Button>
            </div>
          </section>
        )}

        {step === "quiz" && (
          <section>
            <div className="flex items-center justify-between text-sm text-mute">
              <button onClick={() => (i ? setI(i - 1) : setStep("intro"))} className="inline-flex items-center gap-1 hover:text-ink">
                <IconBack className="size-4" /> {t.common.back}
              </button>
              <span>
                {i + 1} {d.of} {DIAGNOSIS_ITEMS.length}
              </span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-gradient-to-r from-mint to-teal transition-all duration-500" style={{ width: `${(i / DIAGNOSIS_ITEMS.length) * 100}%` }} />
            </div>
            <div key={q.key} className="animate-rise">
              <h2 className="mt-12 text-[28px] leading-tight font-semibold tracking-tight text-balance sm:text-4xl">{d.questions[q.key]}</h2>
              <div className="mt-10 grid gap-3 sm:grid-cols-3">
                {(["yes", "no", "unsure"] as const).map((a) => (
                  <button
                    key={a}
                    onClick={() => answer(a)}
                    className={cx(
                      "h-16 rounded-2xl border text-lg font-medium transition active:scale-[0.98]",
                      answers[q.key] === a ? "border-teal bg-mint/10 text-teal-deep" : "border-line bg-white hover:border-teal/50 hover:shadow-[var(--shadow-card)]",
                    )}
                  >
                    {a === "yes" ? d.yes : a === "no" ? d.no : d.notSure}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {step === "result" && (
          <section className="stagger grid gap-6">
            <Card className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
              <div className="relative shrink-0">
                <ProgressRing value={score} size={148} />
                <span className="absolute inset-0 grid place-items-center">
                  <span className="text-4xl font-semibold">{score}</span>
                </span>
              </div>
              <div>
                <p className="text-sm text-mute">{d.resultTitle}</p>
                <p className="mt-1 text-2xl leading-snug font-semibold text-balance">{d.levels[level]}</p>
              </div>
            </Card>

            {!!missing.length && (
              <Card>
                <h2 className="mb-4 font-semibold">{d.missingTitle}</h2>
                <ul className="grid gap-3">
                  {missing.map((m) => (
                    <li key={m.key} className="flex gap-3">
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-amber-soft text-xs font-bold text-amber">!</span>
                      <span>
                        <span className="font-medium">{d.short[m.key]}.</span> <span className="text-mute">{d.fixes[m.key]}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {!!have.length && (
              <Card>
                <h2 className="mb-4 font-semibold">{d.okTitle}</h2>
                <ul className="flex flex-wrap gap-2">
                  {have.map((m) => (
                    <li key={m.key} className="inline-flex items-center gap-1.5 rounded-full bg-mint/15 px-3 py-1.5 text-sm font-medium text-teal-deep">
                      <IconCheck className="size-4" /> {d.short[m.key]}
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            <Card tone="dark">
              <h2 className="text-xl font-semibold">{d.formTitle}</h2>
              <p className="mt-1 text-white/70">{d.formLead}</p>
              <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2 [&_span]:text-white/90">
                <Field label={d.business}>
                  <Input required value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} />
                </Field>
                <Field label={d.name}>
                  <Input required autoComplete="name" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
                </Field>
                <Field label={d.phone}>
                  <Input required type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </Field>
                <Field label={d.email} hint={t.common.optional}>
                  <Input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </Field>
                <Field label={d.city} hint={t.common.optional}>
                  <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                </Field>
                <Field label={d.industry} hint={t.common.optional}>
                  <Input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
                </Field>
                {error && <p className="rounded-xl bg-rose-soft px-4 py-3 text-sm text-rose sm:col-span-2">{error}</p>}
                <Button size="lg" disabled={busy} className="sm:col-span-2">
                  {busy ? d.submitting : d.submit}
                </Button>
                <p className="text-xs text-white/50 sm:col-span-2">{d.privacy}</p>
              </form>
            </Card>
          </section>
        )}

        {step === "sent" && (
          <section className="stagger flex flex-col items-center text-center">
            <span className="grid size-20 place-items-center rounded-full bg-mint/15 text-teal">
              <IconCheckCircle className="size-10" />
            </span>
            <h1 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">{d.thanks}</h1>
            <p className="mt-3 text-mute">{d.thanksLead}</p>
            <div>
              <LinkButton href={wa} target="_blank" rel="noopener" className="mt-8 bg-[#25D366] text-white hover:bg-[#1fb855]">
                <IconWhatsApp /> {t.common.whatsapp}
              </LinkButton>
            </div>
            <button
              className="mt-6 text-sm text-mute underline-offset-2 hover:underline"
              onClick={() => {
                setAnswers({});
                setI(0);
                setForm({ businessName: "", contactName: "", phone: "", email: "", city: "", industry: "" });
                setStep("intro");
              }}
            >
              {d.restart}
            </button>
          </section>
        )}
      </main>

      <footer className="px-5 pb-8 text-center text-xs text-mute">
        <Link href="/" className="hover:text-ink">
          {t.login.eyebrow}
        </Link>{" "}
        · © Rimai Labs
      </footer>
    </div>
  );
}
