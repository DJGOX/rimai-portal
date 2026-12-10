"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/data";
import type { ProjectBundle } from "@/lib/types";

export function useBundle(clientId: string | null | undefined) {
  const [bundle, setBundle] = useState<ProjectBundle | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!clientId) return;
    setBundle(await api.getBundle(clientId));
    setLoading(false);
  }, [clientId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount / client change
    reload();
  }, [reload]);

  return { bundle, loading, reload };
}

export function progressOf(b: ProjectBundle) {
  const total = b.stages.length || 1;
  const done = b.stages.filter((s) => s.status === "done").length;
  const half = b.stages.some((s) => s.status === "in_progress") ? 0.5 : 0;
  return Math.round(((done + half) / total) * 100);
}
