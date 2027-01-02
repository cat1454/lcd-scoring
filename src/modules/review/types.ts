/** Trạng thái xử lý của một mục đánh giá, khớp EntryStatus trong src/prisma/contract.prisma. */
export type ReviewEntryStatus =
  | "not_submitted"
  | "awaiting_score"
  | "submitted"
  | "needs_supplement"
  | "scored"
  | "approved"
  | "locked";

export type DrivePreviewKind = "file" | "folder";

export type DrivePreviewResult =
  | {
      ok: true;
      kind: DrivePreviewKind;
      fileId: string;
      embedUrl: string;
      openUrl: string;
    }
  | {
      ok: false;
      error: string;
    };

export interface ScoringEligibilityEntry {
  status: ReviewEntryStatus;
  supplementDeadline?: Date | null;
}

export interface OfficialScoreInput {
  score: number;
  maxPoints?: number | null;
  selfScore?: number | null;
  reason?: string | null;
  /** true khi sửa điểm của mục đang ở trạng thái scored hoặc approved; mặc định false. */
  isEdit?: boolean;
}

export interface SupplementReturnEntry extends ScoringEligibilityEntry {
  requiresDeclaration: boolean;
  /** Liên chi đoàn đã nộp mục này trong một lần gửi chưa rút. */
  isSubmittedByUnit: boolean;
}

export interface SupplementReturnInput {
  reason: string;
  supplementDeadline?: Date | null;
}

export interface ReviewActivity {
  id?: string | null;
  name: string;
  heldOn: string;
}

export interface ReviewItemActivities {
  code: string;
  label: string;
  countsActivityOnce: boolean;
  activities: readonly ReviewActivity[];
}

export interface DuplicateActivityWarning {
  activityId?: string;
  activityName: string;
  heldOn: string;
  conflictingItemLabels: string[];
}

export interface ReviewNavigableItem extends ScoringEligibilityEntry {
  code: string;
}
