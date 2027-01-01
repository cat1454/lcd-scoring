import type { ScoreTier } from "./types";

/**
 * Kiểm tra một giá trị số có khớp với một bậc điểm `ScoreTier` hay không.
 * Quy ước mặc định: `includeFrom = true` (`>=`), `includeTo = false` (`<`).
 */
export function matchesScoreTier(value: number, tier: ScoreTier): boolean {
  if (tier.equals !== undefined) {
    return value === tier.equals;
  }
  if (tier.from !== undefined) {
    const includeFrom = tier.includeFrom ?? true;
    const meetsLower = includeFrom ? value >= tier.from : value > tier.from;
    if (!meetsLower) return false;
  }
  if (tier.to !== undefined) {
    const includeTo = tier.includeTo ?? false;
    const meetsUpper = includeTo ? value <= tier.to : value < tier.to;
    if (!meetsUpper) return false;
  }
  return true;
}

/**
 * Tra cứu điểm cao nhất trong tất cả các bậc khớp với `value` (không phụ thuộc thứ tự mảng).
 * Trả về `0` nếu không có bậc nào khớp.
 */
export function resolveTierPoints(value: number, tiers: readonly ScoreTier[]): number {
  let bestPoints = 0;
  for (const tier of tiers) {
    if (matchesScoreTier(value, tier) && tier.points > bestPoints) {
      bestPoints = tier.points;
    }
  }
  return bestPoints;
}
