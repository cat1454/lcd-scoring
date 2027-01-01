import type {
  K4Params,
  K5Params,
  K8Params,
  ScoreTier,
  ScoringParams,
  ThresholdCondition,
  UnitSizeGroup,
} from "./types";
import { validateScoringParams } from "./validate-rules";

export type ScoringWarningKind =
  | "TIER_GAP"
  | "TIER_OVERLAP"
  | "UNREACHABLE_MAX_POINTS"
  | "UNIT_SIZE_GROUP_OVERLAP"
  | "UNIT_SIZE_GROUP_GAP";

export interface ScoringRange {
  from?: number;
  to?: number;
  includeFrom: boolean;
  includeTo: boolean;
}

export interface ScoringWarning {
  kind: ScoringWarningKind;
  path: string;
  message: string;
  range?: ScoringRange;
}

export interface TierCheckOptions {
  integerDomain?: boolean;
  path?: string;
}

interface IntegerInterval {
  low: number;
  high: number;
}

interface ContinuousInterval {
  low: number;
  hasLow: boolean;
  high: number;
  hasHigh: boolean;
}

function normalizeZero(value: number): number {
  return value === 0 ? 0 : value;
}

function compareNumbers(a: number, b: number): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function buildRange(
  low: number,
  includeFrom: boolean,
  high: number,
  includeTo: boolean,
): ScoringRange {
  const hasFiniteLow = Number.isFinite(low);
  const hasFiniteHigh = Number.isFinite(high);
  const range: ScoringRange = {
    includeFrom: hasFiniteLow ? includeFrom : false,
    includeTo: hasFiniteHigh ? includeTo : false,
  };
  if (hasFiniteLow) {
    range.from = normalizeZero(low);
  }
  if (hasFiniteHigh) {
    range.to = normalizeZero(high);
  }
  return range;
}

function describeRange(range: ScoringRange): string {
  if (
    range.from !== undefined &&
    range.to !== undefined &&
    range.from === range.to &&
    range.includeFrom &&
    range.includeTo
  ) {
    return `tại mốc ${range.from}`;
  }
  const leftBracket = range.includeFrom ? "[" : "(";
  const rightBracket = range.includeTo ? "]" : ")";
  const leftValue = range.from !== undefined ? String(range.from) : "-∞";
  const rightValue = range.to !== undefined ? String(range.to) : "+∞";
  return `trên khoảng ${leftBracket}${leftValue}, ${rightValue}${rightBracket}`;
}

function toIntegerInterval(tier: ScoreTier): IntegerInterval | null {
  if (tier.equals !== undefined) {
    return Number.isInteger(tier.equals) ? { low: tier.equals, high: tier.equals } : null;
  }
  if (tier.from !== undefined && !Number.isFinite(tier.from)) return null;
  if (tier.to !== undefined && !Number.isFinite(tier.to)) return null;
  const low =
    tier.from === undefined
      ? -Infinity
      : (tier.includeFrom ?? true)
        ? Math.ceil(tier.from)
        : Math.floor(tier.from) + 1;
  const high =
    tier.to === undefined
      ? Infinity
      : (tier.includeTo ?? false)
        ? Math.floor(tier.to)
        : Math.ceil(tier.to) - 1;
  return low <= high ? { low, high } : null;
}

function checkIntegerTierTable(tiers: readonly ScoreTier[], path: string): ScoringWarning[] {
  const intervals = tiers
    .map(toIntegerInterval)
    .filter((item): item is IntegerInterval => item !== null)
    .sort((a, b) => compareNumbers(a.low, b.low) || compareNumbers(a.high, b.high));
  if (intervals.length < 2) return [];
  const warnings: ScoringWarning[] = [];
  let coveredHigh = intervals[0].high;
  for (let i = 1; i < intervals.length; i += 1) {
    const next = intervals[i];
    if (next.low <= coveredHigh) {
      const range = buildRange(next.low, true, Math.min(next.high, coveredHigh), true);
      warnings.push({
        kind: "TIER_OVERLAP",
        path,
        message: `Bảng bậc bị chồng nhau ${describeRange(range)}.`,
        range,
      });
    } else if (next.low > coveredHigh + 1) {
      const range = buildRange(coveredHigh + 1, true, next.low - 1, true);
      warnings.push({
        kind: "TIER_GAP",
        path,
        message: `Bảng bậc bị hở ${describeRange(range)}.`,
        range,
      });
    }
    coveredHigh = Math.max(coveredHigh, next.high);
  }
  return warnings;
}

function toContinuousInterval(tier: ScoreTier): ContinuousInterval | null {
  if (tier.equals !== undefined) {
    return Number.isFinite(tier.equals)
      ? { low: tier.equals, hasLow: true, high: tier.equals, hasHigh: true }
      : null;
  }
  if (tier.from !== undefined && !Number.isFinite(tier.from)) return null;
  if (tier.to !== undefined && !Number.isFinite(tier.to)) return null;
  const low = tier.from ?? -Infinity;
  const hasLow = tier.from !== undefined ? (tier.includeFrom ?? true) : false;
  const high = tier.to ?? Infinity;
  const hasHigh = tier.to !== undefined ? (tier.includeTo ?? false) : false;
  if (low > high || (low === high && !(hasLow && hasHigh))) {
    return null;
  }
  return { low, hasLow, high, hasHigh };
}

function compareContinuousIntervals(a: ContinuousInterval, b: ContinuousInterval): number {
  const lowDiff = compareNumbers(a.low, b.low);
  if (lowDiff !== 0) return lowDiff;
  if (a.hasLow !== b.hasLow) return a.hasLow ? -1 : 1;
  const highDiff = compareNumbers(a.high, b.high);
  if (highDiff !== 0) return highDiff;
  if (a.hasHigh !== b.hasHigh) return a.hasHigh ? 1 : -1;
  return 0;
}

function buildContinuousOverlapRange(
  next: ContinuousInterval,
  coveredHigh: number,
  coveredHasHigh: boolean,
): ScoringRange {
  if (next.high < coveredHigh) {
    return buildRange(next.low, next.hasLow, next.high, next.hasHigh);
  }
  if (coveredHigh < next.high) {
    return buildRange(next.low, next.hasLow, coveredHigh, coveredHasHigh);
  }
  return buildRange(next.low, next.hasLow, coveredHigh, next.hasHigh && coveredHasHigh);
}

function checkContinuousTierTable(tiers: readonly ScoreTier[], path: string): ScoringWarning[] {
  const intervals = tiers
    .map(toContinuousInterval)
    .filter((item): item is ContinuousInterval => item !== null)
    .sort(compareContinuousIntervals);
  if (intervals.length < 2) return [];
  const warnings: ScoringWarning[] = [];
  let coveredHigh = intervals[0].high;
  let coveredHasHigh = intervals[0].hasHigh;
  for (let i = 1; i < intervals.length; i += 1) {
    const next = intervals[i];
    const overlaps =
      next.low < coveredHigh || (next.low === coveredHigh && next.hasLow && coveredHasHigh);
    const touches = !overlaps && next.low === coveredHigh && (next.hasLow || coveredHasHigh);
    if (overlaps) {
      const range = buildContinuousOverlapRange(next, coveredHigh, coveredHasHigh);
      warnings.push({
        kind: "TIER_OVERLAP",
        path,
        message: `Bảng bậc bị chồng nhau ${describeRange(range)}.`,
        range,
      });
    } else if (!touches) {
      const range = buildRange(coveredHigh, !coveredHasHigh, next.low, !next.hasLow);
      warnings.push({
        kind: "TIER_GAP",
        path,
        message: `Bảng bậc bị hở ${describeRange(range)}.`,
        range,
      });
    }
    if (next.high > coveredHigh || (next.high === coveredHigh && next.hasHigh && !coveredHasHigh)) {
      coveredHigh = next.high;
      coveredHasHigh = next.hasHigh;
    }
  }
  return warnings;
}

/**
 * Kiểm tra bảng bậc điểm bị hở hoặc chồng nhau.
 * Không báo hở phía dưới bậc thấp nhất (quy ước dưới bậc thấp nhất nhận 0 điểm).
 */
export function checkTierTable(
  tiers: readonly ScoreTier[],
  options?: TierCheckOptions,
): ScoringWarning[] {
  if (tiers.length < 2) return [];
  const integerDomain = options?.integerDomain ?? false;
  const path = options?.path ?? "tiers";
  return integerDomain
    ? checkIntegerTierTable(tiers, path)
    : checkContinuousTierTable(tiers, path);
}

function toUnitSizeInterval(condition: ThresholdCondition): IntegerInterval | null {
  const { operator, threshold } = condition;
  if (!Number.isFinite(threshold)) return null;
  let low: number;
  let high: number;
  if (operator === ">=") {
    low = Math.max(0, Math.ceil(threshold));
    high = Infinity;
  } else if (operator === ">") {
    low = Math.max(0, Math.floor(threshold) + 1);
    high = Infinity;
  } else if (operator === "<=") {
    low = 0;
    high = Math.floor(threshold);
  } else {
    low = 0;
    high = Math.ceil(threshold) - 1;
  }
  return low <= high ? { low, high } : null;
}

function buildGroupWarning(
  kind: "UNIT_SIZE_GROUP_GAP" | "UNIT_SIZE_GROUP_OVERLAP",
  range: ScoringRange,
): ScoringWarning {
  const action = kind === "UNIT_SIZE_GROUP_OVERLAP" ? "bị chồng nhau" : "bị hở";
  return {
    kind,
    path: "groups",
    message: `Các nhóm quy mô ${action} ${describeRange(range)}.`,
    range,
  };
}

function checkUnitSizeGroups(groups: readonly UnitSizeGroup[]): ScoringWarning[] {
  const intervals = groups
    .map((group) => toUnitSizeInterval(group.condition))
    .filter((item): item is IntegerInterval => item !== null)
    .sort((a, b) => compareNumbers(a.low, b.low) || compareNumbers(a.high, b.high));
  if (intervals.length === 0) {
    return [buildGroupWarning("UNIT_SIZE_GROUP_GAP", buildRange(0, true, Infinity, false))];
  }
  const warnings: ScoringWarning[] = [];
  if (intervals[0].low > 0) {
    warnings.push(
      buildGroupWarning("UNIT_SIZE_GROUP_GAP", buildRange(0, true, intervals[0].low - 1, true)),
    );
  }
  let coveredHigh = intervals[0].high;
  for (let i = 1; i < intervals.length; i += 1) {
    const next = intervals[i];
    if (next.low <= coveredHigh) {
      warnings.push(
        buildGroupWarning(
          "UNIT_SIZE_GROUP_OVERLAP",
          buildRange(next.low, true, Math.min(next.high, coveredHigh), true),
        ),
      );
    } else if (next.low > coveredHigh + 1) {
      warnings.push(
        buildGroupWarning(
          "UNIT_SIZE_GROUP_GAP",
          buildRange(coveredHigh + 1, true, next.low - 1, true),
        ),
      );
    }
    coveredHigh = Math.max(coveredHigh, next.high);
  }
  if (coveredHigh < Infinity) {
    warnings.push(
      buildGroupWarning("UNIT_SIZE_GROUP_GAP", buildRange(coveredHigh + 1, true, Infinity, false)),
    );
  }
  return warnings;
}

function maxTierPoints(tiers: readonly ScoreTier[]): number {
  let best = 0;
  for (const tier of tiers) {
    if (tier.points > best) best = tier.points;
  }
  return best;
}

function pushUnreachableMaxWarning(
  warnings: ScoringWarning[],
  path: string,
  maxPoints: number,
  achievablePoints: number,
): void {
  if (maxPoints > achievablePoints) {
    warnings.push({
      kind: "UNREACHABLE_MAX_POINTS",
      path,
      message: `Điểm trần (${maxPoints}) cao hơn điểm cao nhất có thể đạt (${achievablePoints}).`,
    });
  }
}

function checkK4Warnings(params: K4Params): ScoringWarning[] {
  const warnings: ScoringWarning[] = [];
  let bestModePoints = 0;
  for (const [key, mode] of Object.entries(params.modes)) {
    if (mode.type === "PASS_FAIL") {
      bestModePoints = Math.max(bestModePoints, mode.points);
      continue;
    }
    warnings.push(
      ...checkTierTable(mode.tiers, { integerDomain: false, path: `modes.${key}.tiers` }),
    );
    const tierMax = maxTierPoints(mode.tiers);
    if (mode.maxPoints !== undefined) {
      pushUnreachableMaxWarning(warnings, `modes.${key}.maxPoints`, mode.maxPoints, tierMax);
    }
    const modeReachable =
      mode.maxPoints !== undefined ? Math.min(tierMax, mode.maxPoints) : tierMax;
    bestModePoints = Math.max(bestModePoints, modeReachable);
  }
  pushUnreachableMaxWarning(warnings, "maxPoints", params.maxPoints, bestModePoints);
  return warnings;
}

function checkK5Warnings(params: K5Params): ScoringWarning[] {
  const warnings = checkUnitSizeGroups(params.groups);
  let bestGroupPoints = 0;
  for (let i = 0; i < params.groups.length; i += 1) {
    const group = params.groups[i];
    warnings.push(
      ...checkTierTable(group.tiers, { integerDomain: false, path: `groups[${i}].tiers` }),
    );
    bestGroupPoints = Math.max(bestGroupPoints, maxTierPoints(group.tiers));
  }
  pushUnreachableMaxWarning(warnings, "maxPoints", params.maxPoints, bestGroupPoints);
  return warnings;
}

function checkK8Warnings(params: K8Params): ScoringWarning[] {
  const warnings: ScoringWarning[] = [];
  const { first, second, third, consolation } = params.pointsByRank;
  const highestRank = Math.max(first, second, third, consolation);
  if (params.aggregation === "max") {
    pushUnreachableMaxWarning(warnings, "maxPoints", params.maxPoints, highestRank);
  } else if (highestRank === 0 && params.maxPoints > 0) {
    pushUnreachableMaxWarning(warnings, "maxPoints", params.maxPoints, 0);
  }
  return warnings;
}

function checkTieredParamsWarnings(
  tiers: readonly ScoreTier[],
  maxPoints: number,
  integerDomain: boolean,
): ScoringWarning[] {
  const warnings = checkTierTable(tiers, { integerDomain, path: "tiers" });
  pushUnreachableMaxWarning(warnings, "maxPoints", maxPoints, maxTierPoints(tiers));
  return warnings;
}

/**
 * Kiểm tra toàn bộ cảnh báo cấu hình (bảng bậc hở/chồng, nhóm quy mô hở/chồng,
 * điểm trần không thể đạt tới) cho tham số chấm điểm K1–K10 và MANUAL_ENTRY.
 * Trả về mảng rỗng nếu tham số không hợp lệ theo lược đồ.
 */
export function checkScoringParamsWarnings(params: ScoringParams): ScoringWarning[] {
  const validated = validateScoringParams(params);
  if (!validated.valid) return [];
  const validParams = validated.data;
  switch (validParams.type) {
    case "COUNT_TIERS":
      return checkTieredParamsWarnings(validParams.tiers, validParams.maxPoints, true);
    case "RATIO_TIERS":
      return checkTieredParamsWarnings(validParams.tiers, validParams.maxPoints, false);
    case "PARTICIPATION_MODE":
      return checkK4Warnings(validParams);
    case "UNIT_SIZE_TIERS":
      return checkK5Warnings(validParams);
    case "POINTS_BY_OCCURRENCE": {
      const warnings: ScoringWarning[] = [];
      const total = validParams.pointsByOccurrence.reduce((sum, points) => sum + points, 0);
      pushUnreachableMaxWarning(warnings, "maxPoints", validParams.maxPoints, total);
      return warnings;
    }
    case "AWARD_RANK":
      return checkK8Warnings(validParams);
    case "QUALITATIVE_LEVEL": {
      const warnings: ScoringWarning[] = [];
      const bestLevel = validParams.levels.reduce(
        (best, level) => Math.max(best, level.points),
        0,
      );
      pushUnreachableMaxWarning(warnings, "maxPoints", validParams.maxPoints, bestLevel);
      return warnings;
    }
    case "PASS_FAIL":
    case "CAPPED_PER_ITEM":
    case "VIOLATION_DEDUCTION":
    case "MANUAL_ENTRY":
      return [];
  }
}
