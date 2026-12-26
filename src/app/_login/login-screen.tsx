"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SiteLogo } from "@/components/brand";
import { DemoBanner } from "@/components/demo-banner";
import { IconArrow, IconCheckCircle, IconImage, IconCard, IconSpark } from "@/components/icons";
import { LangSwitch } from "@/components/lang-switch";
import { useSession } from "@/components/session";
import { Button, Field, Input } from "@/components/ui";
import { api, isDemo } from "@/lib/data";
import { useI18n } from "@/lib/i18n";

export function LoginScreen() {
  const { t } = useI18n();
  const { session, ready, setSession } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ready && session) router.replace(session.role === "admin" ? "/admin" : "/portal");
  }, [ready, session, router]);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.sendLoginCode(email.trim());
      setStep("code");
    } catch {
      setError(t.common.error);
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const s = await api.verifyLoginCode(email.trim(), code.trim());
      if (s) setSession(s);
      else setError(t.login.invalid);
    } catch {
      setError(t.login.invalid);
    } finally {
      setBusy(false);
    }
  }

  async function demo(role: "admin" | "client") {
    setSession(await api.demoLogin!(role));
  }

  const perks = [
    { icon: IconSpark, text: t.portal.progress },
    { icon: IconCheckCircle, text: t.nav.approvals },
    { icon: IconImage, text: t.nav.files },
    { icon: IconCard, text: t.nav.payments },
  ];

  return (
    <div className="flex min-h-dvh flex-col">
      <DemoBanner />
      <header className="flex items-center justify-between px-5 py-5 sm:px-10">
        <SiteLogo className="h-7 sm:h-8" />
        <LangSwitch />
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 pt-4 pb-16 sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
        <section className="stagger">
          <p className="text-sm font-semibold tracking-wide text-teal uppercase">{t.login.eyebrow}</p>
          <h1 className="mt-3 text-[40px] leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">{t.login.title}</h1>
          <p className="mt-5 max-w-xl text-lg text-mute">{t.login.lead}</p>
          <ul className="mt-8 grid max-w-md grid-cols-2 gap-3">
            {perks.map(({ icon: I, text }) => (
              <li key={text} className="flex items-center gap-2.5 rounded-2xl bg-paper px-4 py-3 text-sm font-medium">
                <I className="size-5 text-teal" /> {text}
              </li>
            ))}
          </ul>
        </section>

        <section className="animate-rise rounded-[28px] border border-line bg-white p-6 shadow-[var(--shadow-lift)] [animation-delay:150ms] sm:p-9">
          {isDemo ? (
            <div>
              <h2 className="text-xl font-semibold">{t.login.demoTitle}</h2>
              <div className="mt-6 grid gap-3">
                <Button size="lg" onClick={() => demo("client")}>
                  {t.login.demoClient} <IconArrow className="size-5" />
                </Button>
                <Button size="lg" variant="outline" onClick={() => demo("admin")}>
                  {t.login.demoAdmin}
                </Button>
              </div>
            </div>
          ) : step === "email" ? (
            <form onSubmit={sendCode} className="grid gap-5">
              <Field label={t.login.email}>
                <Input type="email" required autoComplete="email" inputMode="email" placeholder={t.login.emailPlaceholder} value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Button size="lg" disabled={busy}>
                {busy ? t.login.sending : t.login.sendCode}
              </Button>
            </form>
          ) : (
            <form onSubmit={verify} className="grid gap-5">
              <p className="text-mute">
                {t.login.codeSent} <strong className="text-ink">{email}</strong>
              </p>
              <Field label={t.login.code}>
                <Input
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6,8}"
                  maxLength={8}
                  className="text-center text-2xl tracking-[0.4em]"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                />
              </Field>
              <Button size="lg" disabled={busy}>
                {busy ? t.login.verifying : t.login.verify}
              </Button>
              <button type="button" className="text-sm text-mute underline-offset-2 hover:underline" onClick={() => setStep("email")}>
                {t.login.otherEmail}
              </button>
            </form>
          )}
          {error && <p className="mt-4 rounded-xl bg-rose-soft px-4 py-3 text-sm text-rose">{error}</p>}

          <div className="mt-8 border-t border-line pt-6">
            <Link href="/diagnostico" className="group flex items-center justify-between gap-3 rounded-2xl bg-night px-5 py-4 text-white transition hover:bg-night-2">
              <span className="font-medium">{t.login.diagnosisCta}</span>
              <IconArrow className="size-5 text-mint transition group-hover:translate-x-1" />
            </Link>
          </div>
          <p className="mt-5 text-xs text-mute">{t.login.install}</p>
        </section>
      </main>
    </div>
  );
}
