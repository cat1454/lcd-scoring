import type {
  OfficialScoreInput,
  ScoringEligibilityEntry,
  SupplementReturnEntry,
  SupplementReturnInput,
} from "./types";

function isValidDate(value: Date | null | undefined): value is Date {
  return value instanceof Date && Number.isFinite(value.getTime());
}

/** Lý do chưa thể chấm hoặc sửa điểm chính thức cho một mục; undefined là đủ điều kiện. */
export function checkScoringEligibility(entry: ScoringEligibilityEntry, now: Date): string | undefined {
  if (!isValidDate(now)) return "Thời điểm kiểm tra không hợp lệ.";
  switch (entry.status) {
    case "submitted":
    case "awaiting_score":
    case "scored":
    case "approved":
      return undefined;
    case "needs_supplement":
      if (!isValidDate(entry.supplementDeadline)) {
        return "Mục đang yêu cầu bổ sung nhưng chưa có hạn bổ sung hợp lệ nên chưa thể chấm.";
      }
      return now > entry.supplementDeadline
        ? undefined
        : "Mục đang trong thời hạn bổ sung của Liên chi đoàn nên chưa thể chấm.";
    case "not_submitted":
      return "Liên chi đoàn chưa nộp mục này; sau hạn nộp, hãy dùng thao tác ghi điểm 0 cho các mục chưa nộp.";
    case "locked":
      return "Mục này đã bị khóa nên không thể chấm hoặc sửa điểm.";
  }
}

/**
 * Kiểm tra điểm chính thức và lý do kèm theo (cho phép số thập phân không âm, không vượt điểm tối đa của mục
 * theo mục "Thẩm định và chấm điểm" trong docs/quyet-dinh-da-chot.md); undefined là hợp lệ.
 */
export function validateOfficialScore({
  score,
  maxPoints,
  selfScore,
  reason,
  isEdit = false,
}: OfficialScoreInput): string | undefined {
  if (!Number.isFinite(score)) return "Điểm chính thức phải là một số hợp lệ.";
  if (score < 0) return "Điểm chính thức không được âm.";
  if (maxPoints != null) {
    if (!Number.isFinite(maxPoints) || maxPoints < 0) return "Điểm tối đa của mục không hợp lệ.";
    if (score > maxPoints) return `Điểm chính thức không được vượt quá điểm tối đa (${maxPoints}).`;
  }
  if (selfScore != null && (!Number.isFinite(selfScore) || selfScore < 0)) {
    return "Điểm tự chấm không hợp lệ.";
  }
  const hasReason = Boolean(reason?.trim());
  if (isEdit) {
    return hasReason ? undefined : "Phải nhập lý do khi sửa điểm chính thức đã chấm.";
  }
  if (selfScore != null && score < selfScore && !hasReason) {
    return "Phải nhập lý do khi điểm chính thức thấp hơn điểm tự chấm của Liên chi đoàn.";
  }
  return undefined;
}

/** Lý do không thể trả bổ sung (hoặc gia hạn bổ sung) cho một mục; undefined là hợp lệ. */
export function checkReturnForSupplement(
  entry: SupplementReturnEntry,
  input: SupplementReturnInput,
  now: Date,
): string | undefined {
  if (!isValidDate(now)) return "Thời điểm kiểm tra không hợp lệ.";
  if (!entry.requiresDeclaration) return "Mục do Đoàn trường tự chấm không áp dụng trả bổ sung.";
  switch (entry.status) {
    case "submitted":
    case "needs_supplement":
    case "scored":
    case "approved":
      // Cho gia hạn ở needs_supplement (dòng 18) và trả bổ sung mục đã chấm/duyệt (mục "Thẩm định và chấm điểm").
      break;
    case "not_submitted":
      return "Liên chi đoàn chưa nộp mục này nên không thể trả bổ sung.";
    case "awaiting_score":
      return "Mục đang chờ Đoàn trường chấm nên không thể trả bổ sung.";
    case "locked":
      return "Mục này đã bị khóa nên không thể trả bổ sung.";
  }
  if (!entry.isSubmittedByUnit) return "Liên chi đoàn chưa từng nộp mục này nên không thể trả bổ sung.";
  if (!input.reason.trim()) return "Phải nhập lý do yêu cầu Liên chi đoàn bổ sung.";
  if (!isValidDate(input.supplementDeadline)) return "Hạn bổ sung không hợp lệ.";
  return input.supplementDeadline > now ? undefined : "Hạn bổ sung phải sau thời điểm hiện tại.";
}
