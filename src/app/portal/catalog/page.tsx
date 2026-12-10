"use client";

import { CatalogEditor } from "@/components/project/catalog";
import { PageHeader } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { usePortal } from "../portal-context";

export default function CatalogPage() {
  const { t } = useI18n();
  const { bundle } = usePortal();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.catalog.title} lead={t.catalog.lead} />
      <CatalogEditor clientId={bundle.client.id} />
    </div>
  );
}
