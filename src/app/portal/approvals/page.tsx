"use client";

import { ApprovalList } from "@/components/project/approvals";
import { PageHeader } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { usePortal } from "../portal-context";

export default function ApprovalsPage() {
  const { t } = useI18n();
  const { bundle, reload } = usePortal();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.approvals.title} lead={t.approvals.lead} />
      <ApprovalList approvals={bundle.approvals} canRespond onChange={reload} />
    </div>
  );
}
