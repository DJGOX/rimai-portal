"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "../types";
import { en } from "./en";
import { es, type Dict } from "./es";
import { pt } from "./pt";

export const DICTS: Record<Lang, Dict> = { es, en, pt };
export const LANGS: Lang[] = ["es", "en", "pt"];
export const LOCALES: Record<Lang, string> = { es: "es-US", en: "en-US", pt: "pt-BR" };

const KEY = "rimai-portal-lang";

interface I18n {
  lang: Lang;
  t: Dict;
  setLang: (l: Lang) => void;
  fmtDate: (iso: string | null) => string;
}

const Ctx = createContext<I18n | null>(null);

export function fill(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("es");

  useEffect(() => {
    const saved = localStorage.getItem(KEY) as Lang | null;
    // Device language first (any of the user's preferred languages we support); English for everything else.
    const device = (navigator.languages?.length ? navigator.languages : [navigator.language])
      .map((l) => l.slice(0, 2).toLowerCase() as Lang)
      .find((l) => LANGS.includes(l));
    const next = saved && LANGS.includes(saved) ? saved : (device ?? "en");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser-only preference after hydration
    setLangState(next);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(KEY, l);
    setLangState(l);
  }, []);

  const fmtDate = useCallback(
    (iso: string | null) => {
      if (!iso) return "—";
      const d = iso.length === 10 ? new Date(iso + "T12:00:00") : new Date(iso);
      return d.toLocaleDateString(LOCALES[lang], { day: "numeric", month: "short", year: "numeric" });
    },
    [lang],
  );

  return <Ctx.Provider value={{ lang, t: DICTS[lang], setLang, fmtDate }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n outside provider");
  return v;
}
