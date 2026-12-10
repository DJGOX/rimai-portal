"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/data";

export type Overview = Awaited<ReturnType<typeof api.overview>>;

export function useOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const reload = useCallback(async () => setData(await api.overview()), []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    reload();
  }, [reload]);
  return { data, reload };
}
