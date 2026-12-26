"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteLogo } from "@/components/brand";
import { LangSwitch } from "@/components/lang-switch";
import { useSession } from "@/components/session";
import { Button, Card } from "@/components/ui";
import { api } from "@/lib/data";
import { useI18n } from "@/lib/i18n";

/** Public page the app stores link to: explains the deletion and lets a signed-in client do it. */
export function DeleteAccount() {
  const { t } = useI18n();
  const a = t.account;
  const { session, ready, setSession } = useSession();
  const [step, setStep] = useState<"info" | "confirm" | "busy" | "done">("info");
  const [error, setError] = useState(false);

  async function remove() {
    setStep("busy");
    setError(false);
    try {
      await api.deleteAccount();
      setSession(null);
      setStep("done");
    } catch {
      setError(true);
      setStep("confirm");
    }
  }

  return (
    <div className="min-h-dvh bg-paper/60">
      <header className="flex items-center justify-between px-5 py-5 sm:px-10">
        <SiteLogo className="h-7 sm:h-8" />
        <LangSwitch />
      </header>
      <main className="mx-auto grid w-full max-w-xl gap-6 px-5 pt-6 pb-20">
        <h1 className="text-[32px] leading-tight font-semibold tracking-tight sm:text-5xl">{step === "done" ? a.deleted : a.deleteTitle}</h1>
        {step !== "done" && (
          <>
            <Card>
              <p>{a.deleteWhat}</p>
              <p className="mt-3 text-mute">{a.deleteKeep}</p>
            </Card>
            {ready && session?.role === "client" ? (
              <div className="grid gap-3">
                <p className="text-sm text-mute">{session.email}</p>
                {error && <p className="rounded-xl bg-rose-soft px-4 py-3 text-sm text-rose">{t.common.error}</p>}
                {step === "info" ? (
                  <Button variant="outline" onClick={() => setStep("confirm")} className="justify-self-start">
                    {a.delete}
                  </Button>
                ) : (
                  <>
                    <p className="font-medium">{a.deleteAsk}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button disabled={step === "busy"} onClick={remove} className="bg-rose hover:bg-rose">
                        {step === "busy" ? a.deleting : a.deleteConfirm}
                      </Button>
                      <Button disabled={step === "busy"} variant="ghost" onClick={() => setStep("info")}>
                        {t.common.cancel}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="grid gap-4">
                <p>{a.deleteSignIn}</p>
                <Link href="/" className="font-semibold text-teal">
                  {t.login.verify}
                </Link>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
