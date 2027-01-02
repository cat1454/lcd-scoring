import { validateTypedParams } from "./score-helpers";
import type {
  AwardRank,
  AwardRankInput,
  CappedPerItemInput,
  ManualEntryInput,
  QualitativeLevelInput,
  ScoreResult,
  ViolationDeductionInput,
} from "./score-types";
import type { K10Params, K7Params, K8Params, K9Params, ManualEntryParams } from "./types";
import { isPlainObject } from "./validate-helpers";

const VALID_AWARD_RANKS = new Set<string>(["first", "second", "third", "consolation"]);

function normalizeZero(value: number): number {
  return value === 0 ? 0 : value;
}

function isNonNegativeInteger(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    Number.isInteger(value) &&
    value >= 0
  );
}

function isNonNegativeFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function scoreCategorizedPerItem(
  pointsByCategory: Record<string, number>,
  maxPoints: number,
  rawCounts: unknown,
): ScoreResult {
  if (!isPlainObject(rawCounts)) {
    return {
      ok: false,
      error: "Trường countsByCategory phải là một đối tượng ánh xạ loại mục sang số lượng.",
    };
  }
  let total = 0;
  for (const [category, count] of Object.entries(rawCounts)) {
    if (!Object.hasOwn(pointsByCategory, category)) {
      return {
        ok: false,
        error: `Loại mục "${category}" không tồn tại trong cấu hình quy tắc.`,
      };
    }
    if (!isNonNegativeInteger(count)) {
      return {
        ok: false,
        error: `Số lượng của loại mục "${category}" phải là số nguyên không âm (>= 0).`,
      };
    }
    total += count * pointsByCategory[category];
  }
  return { ok: true, points: normalizeZero(Math.min(total, maxPoints)) };
}

/** Tính điểm cho quy tắc K7 (Mỗi mục × điểm, có trần; hỗ trợ đơn giá chung hoặc theo loại). */
export function scoreCappedPerItem(params: K7Params, input: CappedPerItemInput): ScoreResult {
  const checked = validateTypedParams<K7Params>(params, "CAPPED_PER_ITEM");
  if (!checked.ok) return checked;
  if (!isPlainObject(input)) {
    return { ok: false, error: "Dữ liệu đầu vào K7 phải là một đối tượng." };
  }
  const hasCount = input.count !== undefined;
  const hasByCategory = input.countsByCategory !== undefined;
  if (hasCount && hasByCategory) {
    return { ok: false, error: "Không được truyền đồng thời count và countsByCategory." };
  }
  if (!hasCount && !hasByCategory) {
    return {
      ok: false,
      error:
        "Phải truyền count (khi cấu hình pointsPerItem) hoặc countsByCategory (khi cấu hình pointsByCategory).",
    };
  }
  if (checked.params.pointsPerItem !== undefined) {
    if (!hasCount) {
      return { ok: false, error: "Quy tắc dùng pointsPerItem nên cần truyền trường count." };
    }
    if (!isNonNegativeInteger(input.count)) {
      return { ok: false, error: "Trường count phải là số nguyên không âm (>= 0)." };
    }
    const rawPoints = input.count * checked.params.pointsPerItem;
    return { ok: true, points: normalizeZero(Math.min(rawPoints, checked.params.maxPoints)) };
  }
  if (!hasByCategory) {
    return {
      ok: false,
      error: "Quy tắc dùng pointsByCategory nên cần truyền trường countsByCategory.",
    };
  }
  return scoreCategorizedPerItem(
    checked.params.pointsByCategory,
    checked.params.maxPoints,
    input.countsByCategory,
  );
}

/** Tính điểm cho quy tắc K8 (Theo hạng giải, hỗ trợ chế độ lấy giải cao nhất max hoặc cộng dồn sum). */
export function scoreAwardRank(params: K8Params, input: AwardRankInput): ScoreResult {
  const checked = validateTypedParams<K8Params>(params, "AWARD_RANK");
  if (!checked.ok) return checked;
  if (!isPlainObject(input)) {
    return { ok: false, error: "Dữ liệu đầu vào K8 phải là một đối tượng." };
  }
  if (!Array.isArray(input.ranks)) {
    return { ok: false, error: "Trường ranks phải là mảng các hạng giải." };
  }
  if (input.ranks.length === 0) {
    return { ok: true, points: 0 };
  }
  let aggregated = 0;
  for (let i = 0; i < input.ranks.length; i += 1) {
    const rank: unknown = input.ranks[i];
    if (typeof rank !== "string" || !VALID_AWARD_RANKS.has(rank)) {
      return {
        ok: false,
        error: `Hạng giải không hợp lệ tại ranks[${i}]: chỉ nhận first, second, third hoặc consolation.`,
      };
    }
    const rankPoints = checked.params.pointsByRank[rank as AwardRank];
    aggregated =
      checked.params.aggregation === "max"
        ? Math.max(aggregated, rankPoints)
        : aggregated + rankPoints;
  }
  return { ok: true, points: normalizeZero(Math.min(aggregated, checked.params.maxPoints)) };
}

/** Tính điểm cho quy tắc K9 (Mức định tính do cán bộ thẩm định chọn). */
export function scoreQualitativeLevel(
  params: K9Params,
  input: QualitativeLevelInput,
): ScoreResult {
  const checked = validateTypedParams<K9Params>(params, "QUALITATIVE_LEVEL");
  if (!checked.ok) return checked;
  if (!isPlainObject(input)) {
    return { ok: false, error: "Dữ liệu đầu vào K9 phải là một đối tượng." };
  }
  if (input.levelCode === null) {
    return { ok: true, points: 0 };
  }
  if (typeof input.levelCode !== "string" || input.levelCode.trim().length === 0) {
    return { ok: false, error: "Trường levelCode phải là mã mức không rỗng hoặc null." };
  }
  const matched = checked.params.levels.find((level) => level.code === input.levelCode);
  if (!matched) {
    return {
      ok: false,
      error: `Mã mức định tính "${input.levelCode}" không tồn tại trong cấu hình quy tắc.`,
    };
  }
  return { ok: true, points: normalizeZero(Math.min(matched.points, checked.params.maxPoints)) };
}

/**
 * Tính điểm trừ cho quy tắc K10 (Trừ điểm mỗi lần vi phạm).
 * Trả về số điểm bị trừ không âm (>= 0) và không tự áp trần hay thêm danh mục lỗi ngoài cấu hình (Q6).
 */
export function scoreViolationDeduction(
  params: K10Params,
  input: ViolationDeductionInput,
): ScoreResult {
  const checked = validateTypedParams<K10Params>(params, "VIOLATION_DEDUCTION");
  if (!checked.ok) return checked;
  if (!isPlainObject(input)) {
    return { ok: false, error: "Dữ liệu đầu vào K10 phải là một đối tượng." };
  }
  if (!isNonNegativeInteger(input.violations)) {
    return { ok: false, error: "Trường violations phải là số nguyên không âm (>= 0)." };
  }
  const deduction =
    input.violations === 0 ? 0 : input.violations * checked.params.pointsPerViolation;
  if (!Number.isFinite(deduction)) {
    return { ok: false, error: "Điểm trừ vượt giới hạn số hữu hạn." };
  }
  return { ok: true, points: normalizeZero(deduction) };
}

/** Tính điểm cho quy tắc Nhập điểm trực tiếp (MANUAL_ENTRY), kiểm tra không vượt trần maxPoints. */
export function scoreManualEntry(params: ManualEntryParams, input: ManualEntryInput): ScoreResult {
  const checked = validateTypedParams<ManualEntryParams>(params, "MANUAL_ENTRY");
  if (!checked.ok) return checked;
  if (!isPlainObject(input)) {
    return { ok: false, error: "Dữ liệu đầu vào MANUAL_ENTRY phải là một đối tượng." };
  }
  if (!isNonNegativeFiniteNumber(input.points)) {
    return { ok: false, error: "Trường points phải là số không âm (>= 0)." };
  }
  if (input.points > checked.params.maxPoints) {
    return {
      ok: false,
      error: `Điểm nhập trực tiếp (${input.points}) không được vượt trần (${checked.params.maxPoints}).`,
    };
  }
  return { ok: true, points: normalizeZero(input.points) };
}

/** Cộng dồn điểm các mục thưởng và cắt ở trần chung bonusCap lấy từ cấu hình kỳ đánh giá. */
export function capBonusTotal(itemScores: readonly number[], bonusCap: number): ScoreResult {
  if (!isNonNegativeFiniteNumber(bonusCap)) {
    return { ok: false, error: "Trần chung điểm thưởng (bonusCap) phải là số không âm (>= 0)." };
  }
  if (!Array.isArray(itemScores)) {
    return { ok: false, error: "Danh sách điểm mục thưởng (itemScores) phải là một mảng." };
  }
  let total = 0;
  for (let i = 0; i < itemScores.length; i += 1) {
    const score: unknown = itemScores[i];
    if (!isNonNegativeFiniteNumber(score)) {
      return {
        ok: false,
        error: `Điểm mục thưởng tại itemScores[${i}] phải là số không âm (>= 0).`,
      };
    }
    total += score;
  }
  return { ok: true, points: normalizeZero(Math.min(total, bonusCap)) };
}
