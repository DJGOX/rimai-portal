"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useBundle } from "@/components/project/use-bundle";
import { useSession } from "@/components/session";
import { Empty, Spinner } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import type { ProjectBundle } from "@/lib/types";

const Ctx = createContext<{ bundle: ProjectBundle; reload: () => Promise<void> } | null>(null);

export function PortalData({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const { t } = useI18n();
  const { bundle, loading, reload } = useBundle(session?.clientId);
  if (loading) return <Spinner label={t.common.loading} />;
  if (!bundle) return <Empty>{t.portal.noProject}</Empty>;
  return <Ctx.Provider value={{ bundle, reload }}>{children}</Ctx.Provider>;
}

export function usePortal() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePortal outside PortalData");
  return v;
}
