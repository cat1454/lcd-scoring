import type { AwardTitleDraft } from "./types";

const TIME_ZONE = "Asia/Ho_Chi_Minh";

export function formatNumber(value: number): string {
  return value.toLocaleString("vi-VN");
}

/** Đổi yyyy-mm-dd sang dd/mm/yyyy. */
export function formatDate(isoDate: string): string {
  return isoDate.split("-").reverse().join("/");
}

export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: TIME_ZONE }).format(date);
}

/** Câu giải thích một danh hiệu, viết từ số đã đọc trong file. */
export function describeAwardTitle(title: AwardTitleDraft, all: AwardTitleDraft[]): string {
  const { minTotalScore, quotaPercent } = title;
  if (quotaPercent !== null) {
    const group = minTotalScore === null ? "số đơn vị" : `số đơn vị đạt từ ${formatNumber(minTotalScore)} điểm`;
    return `Tốt nhất, tối đa ${formatNumber(quotaPercent)}% ${group}, làm tròn xuống`;
  }
  if (minTotalScore !== null) return `Tổng điểm từ ${formatNumber(minTotalScore)} trở lên`;
  const thresholds = all.flatMap((other) => other.minTotalScore ?? []);
  return thresholds.length > 0 ? `Tổng điểm dưới ${formatNumber(Math.min(...thresholds))}` : "Mọi mức điểm";
}
