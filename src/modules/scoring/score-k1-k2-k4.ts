import { validateTypedParams } from "./score-helpers";
import { evaluateRatioInput } from "./score-k3-k5-k6";
import type {
  CountTiersInput,
  ParticipationModeInput,
  PassFailInput,
  ScoreFailure,
  ScoreResult,
} from "./score-types";
import { resolveTierPoints } from "./tier-lookup";
import type { K1Params, K2Params, K4Params, PassFailMode, RatioTiersMode } from "./types";
import { isPlainObject } from "./validate-helpers";

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

function parseIsoDateUtcMs(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const utcMs = Date.UTC(year, month - 1, day);
  const date = new Date(utcMs);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return utcMs;
}

function getMondayWeekKeyUtc(utcMs: number): string {
  const dayOfWeek = new Date(utcMs).getUTCDay();
  const daysSinceMonday = (dayOfWeek + 6) % 7;
  const monday = new Date(utcMs - daysSinceMonday * MS_PER_DAY);
  const year = String(monday.getUTCFullYear()).padStart(4, "0");
  const month = String(monday.getUTCMonth() + 1).padStart(2, "0");
  const day = String(monday.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function countEffectiveFromDates(
  itemDates: unknown,
  maxPerWeek: number | undefined,
): { ok: true; count: number } | ScoreFailure {
  if (!Array.isArray(itemDates)) {
    return { ok: false, error: "Trường itemDates phải là mảng chuỗi ngày dạng YYYY-MM-DD." };
  }
  const countsByWeek = new Map<string, number>();
  for (let i = 0; i < itemDates.length; i += 1) {
    const utcMs = parseIsoDateUtcMs(itemDates[i]);
    if (utcMs === null) {
      return {
        ok: false,
        error: `Ngày không hợp lệ tại itemDates[${i}]: cần chuỗi ngày lịch thực dạng YYYY-MM-DD.`,
      };
    }
    if (maxPerWeek !== undefined) {
      const weekKey = getMondayWeekKeyUtc(utcMs);
      countsByWeek.set(weekKey, (countsByWeek.get(weekKey) ?? 0) + 1);
    }
  }
  if (maxPerWeek === undefined) {
    return { ok: true, count: itemDates.length };
  }
  let total = 0;
  for (const weekCount of countsByWeek.values()) {
    total += Math.min(weekCount, maxPerWeek);
  }
  return { ok: true, count: total };
}

function resolveEffectiveCount(
  params: K2Params,
  input: Record<string, unknown>,
): { ok: true; count: number } | ScoreFailure {
  const hasCount = input.count !== undefined;
  const hasItemDates = input.itemDates !== undefined;
  if (hasCount === hasItemDates) {
    const error = hasCount
      ? "Không được truyền đồng thời cả count và itemDates."
      : "Phải truyền đúng một trong hai trường: count hoặc itemDates.";
    return { ok: false, error };
  }
  const maxPerWeek = params.countingRule?.maxPerWeek;
  if (maxPerWeek !== undefined) {
    if (!hasItemDates) {
      return {
        ok: false,
        error: "Quy tắc có giới hạn maxPerWeek nên cần truyền danh sách ngày itemDates.",
      };
    }
    return countEffectiveFromDates(input.itemDates, maxPerWeek);
  }
  if (hasItemDates) {
    return countEffectiveFromDates(input.itemDates, undefined);
  }
  if (
    typeof input.count !== "number" ||
    !Number.isFinite(input.count) ||
    !Number.isInteger(input.count) ||
    input.count < 0
  ) {
    return { ok: false, error: "Trường count phải là số nguyên không âm (>= 0)." };
  }
  return { ok: true, count: input.count };
}

/** Tính điểm cho quy tắc K1 (Đạt / không đạt). */
export function scorePassFail(params: K1Params, input: PassFailInput): ScoreResult {
  const checked = validateTypedParams<K1Params>(params, "PASS_FAIL");
  if (!checked.ok) return checked;
  if (!isPlainObject(input)) {
    return { ok: false, error: "Dữ liệu đầu vào K1 phải là một đối tượng." };
  }
  if (typeof input.passed !== "boolean") {
    return { ok: false, error: "Trường passed phải là giá trị boolean (true/false)." };
  }
  return { ok: true, points: input.passed ? checked.params.points : 0 };
}

/** Tính điểm cho quy tắc K2 (Bậc theo số lượng, hỗ trợ giới hạn maxPerWeek theo tuần T2–CN). */
export function scoreCountTiers(params: K2Params, input: CountTiersInput): ScoreResult {
  const checked = validateTypedParams<K2Params>(params, "COUNT_TIERS");
  if (!checked.ok) return checked;
  if (!isPlainObject(input)) {
    return { ok: false, error: "Dữ liệu đầu vào K2 phải là một đối tượng." };
  }
  const countResult = resolveEffectiveCount(checked.params, input);
  if (!countResult.ok) return countResult;
  const rawPoints = resolveTierPoints(countResult.count, checked.params.tiers);
  return { ok: true, points: Math.min(rawPoints, checked.params.maxPoints) };
}

function scorePassFailModeRule(
  modeRule: PassFailMode,
  maxPoints: number,
  rawInput: Record<string, unknown>,
): ScoreResult {
  if (
    rawInput.numerator !== undefined ||
    rawInput.denominator !== undefined ||
    rawInput.rounds !== undefined
  ) {
    return { ok: false, error: "Hình thức con kiểu PASS_FAIL không nhận dữ liệu tỷ lệ." };
  }
  if (typeof rawInput.passed !== "boolean") {
    return { ok: false, error: "Trường passed phải là giá trị boolean (true/false)." };
  }
  return { ok: true, points: rawInput.passed ? Math.min(modeRule.points, maxPoints) : 0 };
}

function scoreRatioTiersModeRule(
  modeRule: RatioTiersMode,
  maxPoints: number,
  rawInput: Record<string, unknown>,
): ScoreResult {
  if (rawInput.passed !== undefined) {
    return {
      ok: false,
      error: "Hình thức con kiểu RATIO_TIERS không nhận trường passed; cần truyền dữ liệu tỷ lệ.",
    };
  }
  const effectiveMaxPoints =
    modeRule.maxPoints !== undefined ? Math.min(modeRule.maxPoints, maxPoints) : maxPoints;
  return evaluateRatioInput(
    modeRule.tiers,
    effectiveMaxPoints,
    modeRule.roundAggregation,
    rawInput,
  );
}

/** Tính điểm cho quy tắc K4 (Theo hình thức tham gia), hỗ trợ cả nhánh con K1 và K3. */
export function scoreParticipationMode(
  params: K4Params,
  input: ParticipationModeInput,
): ScoreResult {
  const checked = validateTypedParams<K4Params>(params, "PARTICIPATION_MODE");
  if (!checked.ok) return checked;
  if (!isPlainObject(input)) {
    return { ok: false, error: "Dữ liệu đầu vào K4 phải là một đối tượng." };
  }
  if (input.mode === null) {
    return { ok: true, points: 0 };
  }
  if (typeof input.mode !== "string") {
    return { ok: false, error: "Trường mode phải là chuỗi mã hình thức hoặc null." };
  }
  const modeRule = Object.hasOwn(checked.params.modes, input.mode)
    ? checked.params.modes[input.mode]
    : undefined;
  if (!modeRule) {
    return { ok: false, error: "Hình thức tham gia không tồn tại trong cấu hình quy tắc." };
  }
  if (modeRule.type === "RATIO_TIERS") {
    return scoreRatioTiersModeRule(modeRule, checked.params.maxPoints, input);
  }
  return scorePassFailModeRule(modeRule, checked.params.maxPoints, input);
}
