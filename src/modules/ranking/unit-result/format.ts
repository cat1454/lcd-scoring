import { BigNumber } from "@prisma/orm-postgres/runtime";

import { formatScore as formatDecimalScore } from "../format";

/** Phần của AwardTitle cần để sinh câu giải thích mốc danh hiệu. */
interface AwardTitleRuleDescriptor {
  name: string;
  minTotalScore: BigNumber | null;
  quotaPercent: BigNumber | null;
  quotaRounding: "down" | null;
}

const dayFormat = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});

export function formatScore(value: BigNumber): string {
  return formatDecimalScore(value.toFixed());
}

/** Số trong file bộ tiêu chí: TC1 là "1", TC1.ND3.2 là "3.2", DT4 là "4". */
export function formatDisplayNumber(code: string): string {
  return code.replace(/^.*(TC|ND|DT)/, "");
}

/** Định dạng dd/mm/yyyy theo giờ Việt Nam. */
export function formatDay(date: Date): string {
  return dayFormat.format(date);
}

/** Tỷ lệ chiều dài thanh trang trí, giới hạn trong khoảng 0 đến 100. */
export function toPercentWidth(score: BigNumber, maxPoints: BigNumber): number {
  if (!maxPoints.isGreaterThan(0) || !score.isGreaterThan(0)) return 0;
  const percent = score.dividedBy(maxPoints).times(100).toNumber();
  return Math.min(100, Math.max(0, percent));
}

/** Câu giải thích mốc danh hiệu sinh trực tiếp từ cấu hình xếp loại. */
export function describeAwardTitleRule(
  title: AwardTitleRuleDescriptor,
  allTitles: readonly AwardTitleRuleDescriptor[],
): string {
  if (title.quotaPercent !== null) {
    const rounding = title.quotaRounding === "down" ? ", làm tròn xuống" : "";
    if (title.minTotalScore !== null) {
      return `Đạt từ ${formatScore(title.minTotalScore)} điểm trở lên và thuộc nhóm cao nhất, tối đa ${formatScore(title.quotaPercent)}% số đơn vị đạt mốc${rounding}`;
    }
    return `Thuộc nhóm cao nhất, tối đa ${formatScore(title.quotaPercent)}% số đơn vị${rounding}`;
  }
  if (title.minTotalScore !== null) {
    return `Từ ${formatScore(title.minTotalScore)} điểm trở lên là ${title.name}`;
  }
  const thresholds = allTitles.flatMap((other) => (other.minTotalScore === null ? [] : [other.minTotalScore]));
  if (thresholds.length === 0) return title.name;
  const lowest = thresholds.reduce((min, current) => (current.isLessThan(min) ? current : min));
  return `Dưới ${formatScore(lowest)} điểm là ${title.name}`;
}
