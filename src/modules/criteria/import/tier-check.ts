import type { ScoreTier, ScoringParams, ThresholdCondition, UnitSizeGroup } from "@/modules/scoring";

/** Một bậc viết thành khoảng, biên trên mở là Infinity. */
interface Interval {
  low: number;
  hasLow: boolean;
  high: number;
  hasHigh: boolean;
}

/** Tìm các bậc hoặc nhóm quy mô chồng nhau, để hở (phân tích yêu cầu mục 2). Dưới bậc thấp nhất là 0 điểm. */
export function findTierProblems(params: ScoringParams): string[] {
  switch (params.type) {
    case "COUNT_TIERS":
      return checkTiers(params.tiers, true);
    case "RATIO_TIERS":
      return checkTiers(params.tiers, false);
    case "UNIT_SIZE_TIERS":
      return [...checkGroups(params.groups), ...params.groups.flatMap(({ tiers }) => checkTiers(tiers, false))];
    case "PARTICIPATION_MODE":
      return Object.values(params.modes).flatMap((mode) => (mode.type === "RATIO_TIERS" ? checkTiers(mode.tiers, false) : []));
    default:
      return [];
  }
}

/** Mỗi quy mô phải thuộc đúng một nhóm; chỉ cần thử quanh các ngưỡng, vì giữa hai ngưỡng kết quả không đổi. */
function checkGroups(groups: UnitSizeGroup[]): string[] {
  const sizes = groups.flatMap(({ condition: { threshold } }) => [Math.ceil(threshold) - 1, Math.ceil(threshold), Math.floor(threshold) + 1]);
  return [...new Set([0, ...sizes])].filter((size) => size >= 0).sort((a, b) => a - b).flatMap((size) => {
    const matches = groups.filter(({ condition }) => isInGroup(size, condition)).length;
    if (matches === 1) return [];
    return [matches === 0 ? `đơn vị có ${size} người không thuộc nhóm quy mô nào.` : `đơn vị có ${size} người thuộc ${matches} nhóm quy mô.`];
  });
}

function isInGroup(size: number, { operator, threshold }: ThresholdCondition): boolean {
  switch (operator) {
    case ">=": return size >= threshold;
    case ">": return size > threshold;
    case "<=": return size <= threshold;
    case "<": return size < threshold;
  }
}

function checkTiers(tiers: ScoreTier[], isInteger: boolean): string[] {
  const intervals = tiers
    .map((tier) => toInterval(tier, isInteger))
    .sort((a, b) => a.low - b.low || Number(b.hasLow) - Number(a.hasLow));
  return intervals.slice(1).flatMap((next, index) => {
    const previous = intervals[index];
    if (next.low < previous.high || (next.low === previous.high && next.hasLow && previous.hasHigh)) {
      return [`các bậc chồng nhau ở mốc ${next.low}.`];
    }
    const isTouching = isInteger
      ? next.low - previous.high <= 1
      : next.low === previous.high && (next.hasLow || previous.hasHigh);
    return isTouching ? [] : [`các bậc để hở ở mốc ${previous.high}.`];
  });
}

/** Số lượng luôn là số nguyên nên đổi về khoảng đóng, để [2, 5) và [5, 6) là hai bậc liền nhau. */
function toInterval({ from, to, includeFrom = true, includeTo = false, equals }: ScoreTier, isInteger: boolean): Interval {
  if (equals !== undefined) return { low: equals, hasLow: true, high: equals, hasHigh: true };
  const low = from ?? -Infinity;
  const high = to ?? Infinity;
  if (!isInteger) return { low, hasLow: includeFrom, high, hasHigh: includeTo };
  return {
    low: includeFrom ? Math.ceil(low) : Math.floor(low) + 1, hasLow: true,
    high: includeTo ? Math.floor(high) : Math.ceil(high) - 1, hasHigh: true,
  };
}
