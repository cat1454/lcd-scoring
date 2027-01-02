/** Trạng thái xử lý của một điều kiện, giá trị theo EntryStatus trong src/prisma/contract.prisma. */
export type EntryStatus =
  | "not_submitted"
  | "awaiting_score"
  | "submitted"
  | "needs_supplement"
  | "scored"
  | "approved"
  | "locked";

/** Nhãn của cả hồ sơ; không lưu trong CSDL. */
export type DossierStatus = "not_submitted" | "needs_supplement" | "scored" | "reviewing" | "submitted";

/** Lý do chặn mọi thao tác khi kết quả của kỳ đã công bố; Đoàn trường mở lại thì hết chặn. */
export const RESULTS_PUBLISHED = "Đoàn trường đã công bố xếp loại nên hồ sơ đã khóa.";

export interface ConditionReview {
  status: EntryStatus;
  /** Liên chi đoàn đã nộp điều kiện này trong một lần gửi chưa rút. */
  isSubmittedByUnit: boolean;
  hasOfficialScore: boolean;
  hasFeedback: boolean;
}

export interface DossierReview {
  /** Có ít nhất một lần gửi chưa rút. */
  isSubmitted: boolean;
  /**
   * Mọi điều kiện của bộ tiêu chí, kể cả điều kiện chưa nộp và điều kiện Đoàn trường tự chấm,
   * cùng các mục thưởng Liên chi đoàn đã nộp. Không đưa vào mục thưởng không nộp hoặc Đoàn trường tự nhập.
   */
  conditions: ConditionReview[];
}

export type SubmittableCondition = { isComplete: boolean } & (
  | { status: Exclude<EntryStatus, "needs_supplement"> }
  | { status: "needs_supplement"; supplementDeadline: Date }
);

/** Đoàn trường đã lưu điểm hoặc phản hồi cho điều kiện Liên chi đoàn nộp; điểm Đoàn trường tự nhập không tính. */
function hasReviewStarted(conditions: ConditionReview[]): boolean {
  return conditions.some(
    ({ isSubmittedByUnit, hasOfficialScore, hasFeedback }) => isSubmittedByUnit && (hasOfficialScore || hasFeedback),
  );
}

/** Xét từ trên xuống, lấy dòng đúng đầu tiên (docs/quyet-dinh-da-chot.md, "Trạng thái cả hồ sơ"). */
export function getDossierStatus({ isSubmitted, conditions }: DossierReview): DossierStatus {
  if (!isSubmitted) return "not_submitted";
  if (conditions.some(({ status }) => status === "needs_supplement")) return "needs_supplement";
  if (conditions.length > 0 && conditions.every(({ hasOfficialScore }) => hasOfficialScore)) return "scored";
  return hasReviewStarted(conditions) ? "reviewing" : "submitted";
}

/** Lý do Liên chi đoàn không rút được hồ sơ; undefined là rút được. */
export function checkWithdrawal(
  { isSubmitted, conditions }: DossierReview,
  submissionDeadline: Date,
  now: Date,
): string | undefined {
  if (!isSubmitted) return "Hồ sơ chưa gửi nên không cần rút.";
  if (now > submissionDeadline) return "Đã hết hạn nộp nên không rút được hồ sơ.";
  if (hasReviewStarted(conditions)) {
    return "Đoàn trường đã chấm hoặc phản hồi điều kiện trong hồ sơ nên không rút được.";
  }
  return undefined;
}

/** Lý do một điều kiện hoặc mục thưởng không chuyển sang "Đã nộp" được; undefined là nộp được. Điều kiện bị trả lại theo hạn bổ sung. */
export function checkConditionSubmission(
  condition: SubmittableCondition,
  submissionDeadline: Date,
  now: Date,
): string | undefined {
  switch (condition.status) {
    case "not_submitted":
      if (now > submissionDeadline) return "Đã hết hạn nộp hồ sơ.";
      break;
    case "needs_supplement":
      if (now > condition.supplementDeadline) return "Đã hết hạn bổ sung mục này.";
      break;
    case "awaiting_score":
      return "Mục này do Đoàn trường tự chấm, Liên chi đoàn không cần nộp.";
    case "submitted":
      return "Mục này đã nộp rồi.";
    case "scored":
    case "approved":
    case "locked":
      return "Đoàn trường đã chấm mục này nên không nộp được nữa.";
  }
  return condition.isComplete ? undefined : "Mục này chưa kê khai đủ.";
}
