import { type ComponentProps } from "react";

import { StatusBadge } from "@/components/ui/status-badge";

import type { DossierStatus, EntryStatus } from "../dossier-status";

type Badge = Pick<ComponentProps<typeof StatusBadge>, "tone"> & { label: string };

const DOSSIER_BADGES: Record<DossierStatus, Badge> = {
  not_submitted: { tone: "neutral", label: "Chưa gửi" },
  submitted: { tone: "warning", label: "Đã gửi" },
  reviewing: { tone: "info", label: "Đang chấm" },
  needs_supplement: { tone: "danger", label: "Cần bổ sung" },
  scored: { tone: "success", label: "Đã chấm" },
};

const SCORED: Badge = { tone: "success", label: "Đã chấm" };
const ENTRY_BADGES: Partial<Record<EntryStatus, Badge>> = {
  submitted: { tone: "info", label: "Đã nộp" },
  needs_supplement: { tone: "danger", label: "Cần bổ sung" },
  scored: SCORED,
  approved: SCORED,
  locked: SCORED,
};

/** Dòng "Hồ sơ" kèm nhãn của cả hồ sơ. */
export function DossierStatusLine({ status }: { status: DossierStatus }) {
  const { tone, label } = DOSSIER_BADGES[status];
  return (
    <p className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
      Hồ sơ
      <StatusBadge tone={tone}>{label}</StatusBadge>
    </p>
  );
}

/** Nhãn xử lý của một mục; mục chưa nộp hoặc chờ Đoàn trường tự chấm thì không có. */
export function EntryStatusBadge({ status }: { status: EntryStatus }) {
  const badge = ENTRY_BADGES[status];
  return badge && <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>;
}
