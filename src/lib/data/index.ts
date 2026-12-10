"use client";

import type { PortalApi } from "./api";
import { demoApi } from "./demo";
import { remoteApi } from "./remote";

/** Set at build time in next.config.ts: "remote" when DATABASE_URL exists, otherwise "demo". */
export const isDemo = process.env.NEXT_PUBLIC_BACKEND !== "remote";

export const api: PortalApi = isDemo ? demoApi : remoteApi;
