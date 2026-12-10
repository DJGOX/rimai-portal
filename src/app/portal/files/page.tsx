"use client";

import { FileManager } from "@/components/project/files";
import { PageHeader } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { usePortal } from "../portal-context";

export default function FilesPage() {
  const { t } = useI18n();
  const { bundle, reload } = usePortal();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={t.files.title} lead={t.files.lead} />
      <FileManager projectId={bundle.project.id} files={bundle.files} by="client" onChange={reload} />
    </div>
  );
}
