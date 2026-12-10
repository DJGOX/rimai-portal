import { Suspense } from "react";
import type { Metadata } from "next";
import { PortalShell } from "./portal-shell";

export const metadata: Metadata = { title: "Mi proyecto" };

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <PortalShell>{children}</PortalShell>
    </Suspense>
  );
}
