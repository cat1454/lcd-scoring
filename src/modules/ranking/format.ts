import type { AwardBadgeTone, QuotaSummaryView } from "./view-types";

const TIME_ZONE = "Asia/Ho_Chi_Minh";
const DECIMAL_PATTERN = /^([+-]?)(\d+)(?:\.(\d+))?$/;

export function formatSchoolYear(schoolYear: string): string {
  return schoolYear.replace("-", "–");
}

export function formatPublishedAt(date: Date): string {
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: TIME_ZONE,
  }).format(date);
}

/**
 * Đổi chuỗi số thập phân sang định dạng Việt Nam (dấu chấm hàng nghìn, dấu phẩy phần lẻ).
 * Thao tác trên chuỗi để không làm tròn hay mất chữ số do số thực JavaScript.
 */
export function formatScore(decimalText: string): string {
  const match = DECIMAL_PATTERN.exec(decimalText.trim());
  if (!match) return decimalText;

  const [, rawSign, rawInteger, rawFraction = ""] = match;
  const integer = rawInteger.replace(/^0+(?=\d)/, "");
  const fraction = rawFraction.replace(/0+$/, "");
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const isZero = integer === "0" && fraction === "";
  const sign = rawSign === "-" && !isZero ? "-" : "";

  return fraction ? `${sign}${grouped},${fraction}` : `${sign}${grouped}`;
}

/** Chọn sắc thái nhãn theo cấu hình danh hiệu; không phụ thuộc BigNumber để dùng được ở trình duyệt. */
export function getAwardTitleTone(title: {
  minTotalScore: unknown | null;
  quotaPercent: unknown | null;
}): AwardBadgeTone {
  if (title.quotaPercent !== null) return "info";
  if (title.minTotalScore !== null) return "success";
  return "neutral";
}

/** Sinh câu giải thích số suất tối đa từ cấu hình danh hiệu, không viết cứng ngưỡng hay phần trăm. */
export function describeQuota(quota: QuotaSummaryView): string {
  const percent = formatScore(quota.quotaPercent);
  const threshold = quota.minTotalScore === null ? null : formatScore(quota.minTotalScore);

  if (quota.eligibleCount === null || quota.maxSeats === null) {
    const group = threshold === null
      ? "số Liên chi đoàn"
      : `số Liên chi đoàn đạt từ ${threshold} điểm`;
    return `Chưa tính được số suất ${quota.titleName} vì còn Liên chi đoàn thiếu điểm chính thức (${percent}% ${group}, làm tròn xuống).`;
  }

  const group = threshold === null
    ? `${quota.eligibleCount} Liên chi đoàn trong kỳ`
    : `${quota.eligibleCount} Liên chi đoàn đạt từ ${threshold} điểm`;
  return `${group}, nên ${quota.titleName} tối đa ${quota.maxSeats} suất (${percent}% của ${quota.eligibleCount}, làm tròn xuống).`;
}
