import { validateTypedParams } from "./score-helpers";
import type {
  PointsByOccurrenceInput,
  RatioRoundInput,
  RatioTiersInput,
  ScoreFailure,
  ScoreResult,
  UnitSizeTiersInput,
} from "./score-types";
import { resolveTierPoints } from "./tier-lookup";
import type {
  K3Params,
  K5Params,
  K6Params,
  RoundAggregation,
  ScoreTier,
  ThresholdCondition,
} from "./types";
import { isPlainObject } from "./validate-helpers";

const ZERO_BIGINT = BigInt(0);
const ONE_BIGINT = BigInt(1);
const PERCENT_SCALE_BIGINT = BigInt(100);
const FRACTION_SCALE = 1e12;
const FRACTION_SCALE_BIGINT = BigInt(FRACTION_SCALE);

function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < ZERO_BIGINT ? -a : a;
  let y = b < ZERO_BIGINT ? -b : b;
  while (y !== ZERO_BIGINT) {
    const remainder = x % y;
    x = y;
    y = remainder;
  }
  return x;
}

function validateRatioPair(
  numerator: unknown,
  denominator: unknown,
  contextLabel?: string,
): { ok: true; pair: RatioRoundInput } | ScoreFailure {
  const suffix = contextLabel ? ` ${contextLabel}` : "";
  if (typeof numerator !== "number" || !Number.isFinite(numerator) || numerator < 0) {
    return { ok: false, error: `Tử số${suffix} phải là số không âm (>= 0).` };
  }
  if (typeof denominator !== "number" || !Number.isFinite(denominator)) {
    return { ok: false, error: `Mẫu số${suffix} phải là số dương (> 0).` };
  }
  if (denominator === 0) {
    return { ok: false, error: `Mẫu số${suffix} không được bằng 0.` };
  }
  if (denominator < 0) {
    return { ok: false, error: `Mẫu số${suffix} phải là số dương (> 0).` };
  }
  return {
    ok: true,
    pair: {
      numerator: numerator === 0 ? 0 : numerator,
      denominator,
    },
  };
}

function computeSinglePercent(pair: RatioRoundInput): number {
  const percent = (pair.numerator * 100) / pair.denominator;
  return percent === 0 ? 0 : percent;
}

function computeExactIntegerAveragePercent(rounds: readonly RatioRoundInput[]): number {
  let sumNum = ZERO_BIGINT;
  let sumDen = ONE_BIGINT;
  for (const round of rounds) {
    const numPart = BigInt(round.numerator);
    const denPart = BigInt(round.denominator);
    const nextNum = sumNum * denPart + numPart * sumDen;
    const nextDen = sumDen * denPart;
    const divisor = gcdBigInt(nextNum, nextDen);
    sumNum = nextNum / divisor;
    sumDen = nextDen / divisor;
  }
  const scaledNum = sumNum * PERCENT_SCALE_BIGINT;
  const scaledDen = sumDen * BigInt(rounds.length);
  const divisor = gcdBigInt(scaledNum, scaledDen);
  const num = scaledNum / divisor;
  const den = scaledDen / divisor;
  const whole = num / den;
  const rem = num % den;
  if (rem === ZERO_BIGINT) {
    return Number(whole);
  }
  const scaled = Number((rem * FRACTION_SCALE_BIGINT) / den);
  const frac = scaled === 0 ? 1e-12 : scaled / FRACTION_SCALE;
  return Number(whole) + frac;
}

function computeAveragePercent(rounds: readonly RatioRoundInput[]): number {
  const allSafeIntegers = rounds.every(
    (round) => Number.isSafeInteger(round.numerator) && Number.isSafeInteger(round.denominator),
  );
  if (allSafeIntegers) {
    return computeExactIntegerAveragePercent(rounds);
  }
  let totalPercent = 0;
  for (const round of rounds) {
    totalPercent += (round.numerator * 100) / round.denominator;
  }
  const average = totalPercent / rounds.length;
  return average === 0 ? 0 : average;
}

function validateRounds(
  rawRounds: unknown,
): { ok: true; rounds: RatioRoundInput[] } | ScoreFailure {
  if (!Array.isArray(rawRounds) || rawRounds.length === 0) {
    return { ok: false, error: "Trường rounds phải là mảng không rỗng chứa các đợt tỷ lệ." };
  }
  const rounds: RatioRoundInput[] = [];
  for (let i = 0; i < rawRounds.length; i += 1) {
    const item = rawRounds[i];
    if (!isPlainObject(item)) {
      return {
        ok: false,
        error: `Phần tử tại rounds[${i}] phải là một đối tượng chứa numerator và denominator.`,
      };
    }
    const pairResult = validateRatioPair(item.numerator, item.denominator, `tại rounds[${i}]`);
    if (!pairResult.ok) return pairResult;
    rounds.push(pairResult.pair);
  }
  return { ok: true, rounds };
}

function matchesThresholdCondition(value: number, condition: ThresholdCondition): boolean {
  switch (condition.operator) {
    case ">=":
      return value >= condition.threshold;
    case ">":
      return value > condition.threshold;
    case "<=":
      return value <= condition.threshold;
    case "<":
      return value < condition.threshold;
  }
}

/**
 * Helper nội bộ dùng chung cho K3 và nhánh con RATIO_TIERS của K4.
 * Xác thực đầu vào tỷ lệ đơn đợt hoặc nhiều đợt rồi tra bậc điểm và cắt ở `maxPoints`.
 */
export function evaluateRatioInput(
  tiers: readonly ScoreTier[],
  maxPoints: number,
  roundAggregation: RoundAggregation | undefined,
  rawInput: Record<string, unknown>,
): ScoreResult {
  const hasRounds = rawInput.rounds !== undefined;
  const hasSingle = rawInput.numerator !== undefined || rawInput.denominator !== undefined;
  if (hasRounds && hasSingle) {
    return { ok: false, error: "Không được truyền đồng thời rounds và numerator/denominator." };
  }
  if (!hasRounds && !hasSingle) {
    return {
      ok: false,
      error: "Phải truyền numerator và denominator (hoặc rounds khi có gộp nhiều đợt).",
    };
  }
  let percent: number;
  if (hasRounds) {
    if (roundAggregation !== "average") {
      return {
        ok: false,
        error:
          "Quy tắc không cấu hình gộp nhiều đợt (roundAggregation) nên cần truyền trực tiếp numerator và denominator.",
      };
    }
    const roundsResult = validateRounds(rawInput.rounds);
    if (!roundsResult.ok) return roundsResult;
    percent = computeAveragePercent(roundsResult.rounds);
  } else {
    const pairResult = validateRatioPair(rawInput.numerator, rawInput.denominator);
    if (!pairResult.ok) return pairResult;
    percent = computeSinglePercent(pairResult.pair);
  }
  const rawPoints = resolveTierPoints(percent, tiers);
  return { ok: true, points: Math.min(rawPoints, maxPoints) };
}

/** Tính điểm cho quy tắc K3 (Bậc theo tỷ lệ %, hỗ trợ gộp trung bình cộng nhiều đợt). */
export function scoreRatioTiers(params: K3Params, input: RatioTiersInput): ScoreResult {
  const checked = validateTypedParams<K3Params>(params, "RATIO_TIERS");
  if (!checked.ok) return checked;
  if (!isPlainObject(input)) {
    return { ok: false, error: "Dữ liệu đầu vào K3 phải là một đối tượng." };
  }
  return evaluateRatioInput(
    checked.params.tiers,
    checked.params.maxPoints,
    checked.params.roundAggregation,
    input,
  );
}

/** Tính điểm cho quy tắc K5 (Bậc theo quy mô đơn vị). */
export function scoreUnitSizeTiers(params: K5Params, input: UnitSizeTiersInput): ScoreResult {
  const checked = validateTypedParams<K5Params>(params, "UNIT_SIZE_TIERS");
  if (!checked.ok) return checked;
  if (!isPlainObject(input)) {
    return { ok: false, error: "Dữ liệu đầu vào K5 phải là một đối tượng." };
  }
  if (
    typeof input.unitSize !== "number" ||
    !Number.isFinite(input.unitSize) ||
    input.unitSize < 0
  ) {
    return { ok: false, error: "Trường unitSize phải là số không âm (>= 0)." };
  }
  const pairResult = validateRatioPair(input.numerator, input.denominator);
  if (!pairResult.ok) return pairResult;
  const matchedGroups = checked.params.groups.filter((group) =>
    matchesThresholdCondition(input.unitSize, group.condition),
  );
  if (matchedGroups.length === 0) {
    return { ok: false, error: "Không có nhóm quy mô nào khớp với giá trị quy mô đơn vị." };
  }
  if (matchedGroups.length > 1) {
    return {
      ok: false,
      error: "Có nhiều hơn một nhóm quy mô cùng khớp với giá trị quy mô đơn vị.",
    };
  }
  const percent = computeSinglePercent(pairResult.pair);
  const rawPoints = resolveTierPoints(percent, matchedGroups[0].tiers);
  return { ok: true, points: Math.min(rawPoints, checked.params.maxPoints) };
}

/** Tính điểm cho quy tắc K6 (Điểm theo lần thứ, cộng dồn và cắt ở trần maxPoints). */
export function scorePointsByOccurrence(
  params: K6Params,
  input: PointsByOccurrenceInput,
): ScoreResult {
  const checked = validateTypedParams<K6Params>(params, "POINTS_BY_OCCURRENCE");
  if (!checked.ok) return checked;
  if (!isPlainObject(input)) {
    return { ok: false, error: "Dữ liệu đầu vào K6 phải là một đối tượng." };
  }
  if (
    typeof input.occurrences !== "number" ||
    !Number.isFinite(input.occurrences) ||
    !Number.isInteger(input.occurrences) ||
    input.occurrences < 0
  ) {
    return { ok: false, error: "Trường occurrences phải là số nguyên không âm (>= 0)." };
  }
  const limit = Math.min(input.occurrences, checked.params.pointsByOccurrence.length);
  let total = 0;
  for (let i = 0; i < limit; i += 1) {
    total += checked.params.pointsByOccurrence[i];
  }
  return { ok: true, points: Math.min(total, checked.params.maxPoints) };
}
