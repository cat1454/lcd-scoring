import { STEPS } from "@/components/layout/step-bar";

import type { Progress } from "./completeness";
import type { DossierStatus } from "./dossier-status";

/** Vượt qua bước cuối: cả 5 bước đã xong. */
export const ALL_STEPS_DONE = STEPS.length + 1;

export interface DossierProgress {
  status: DossierStatus;
  /** Số điều kiện đã kê khai đủ. */
  progress: Progress;
  /** Đoàn trường đã công bố xếp loại của kỳ. */
  isPublished: boolean;
}

/** Bước đang làm của một LCĐ, đếm từ 1 (docs/so-do-nghiep-vu.md, "Luồng 5 bước"); null là chưa chốt bộ tiêu chí. */
export function getCurrentStep(dossier: DossierProgress | null): number {
  if (!dossier) return 1;
  const { status, progress, isPublished } = dossier;
  if (isPublished) return ALL_STEPS_DONE;
  switch (status) {
    case "not_submitted":
      return progress.completed < progress.total ? 2 : 3;
    case "needs_supplement":
      return 3;
    case "submitted":
    case "reviewing":
      return 4;
    case "scored":
      return 5;
  }
}
