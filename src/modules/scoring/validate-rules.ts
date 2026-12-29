import {
  SCORING_TYPES,
  type ScoringParams,
  type ScoringType,
  type ValidationError,
  type ValidationResult,
} from "./types";
import {
  checkNonEmptyString,
  checkNumber,
  checkOptionalRoundAggregation,
  checkOptionalString,
  checkPositiveInteger,
  checkStringArray,
  checkThresholdOperator,
  checkTierList,
  checkUnknownKeys,
  isPlainObject,
  joinPath,
  pushError,
} from "./validate-helpers";

type RuleValidator = (raw: Record<string, unknown>, errors: ValidationError[]) => void;

const K1_KEYS = new Set(["type", "points", "note"]);
const K2_KEYS = new Set(["type", "tiers", "countingRule", "maxPoints", "note"]);
const COUNTING_RULE_KEYS = new Set(["maxPerWeek"]);
const K3_KEYS = new Set([
  "type",
  "numerator",
  "denominator",
  "roundAggregation",
  "tiers",
  "maxPoints",
  "note",
]);
const K4_KEYS = new Set(["type", "maxPoints", "modes", "note"]);
const K4_PASS_FAIL_KEYS = new Set(["type", "points", "evidence", "note"]);
const K4_RATIO_TIERS_KEYS = new Set([
  "type",
  "numerator",
  "denominator",
  "roundAggregation",
  "tiers",
  "maxPoints",
  "evidence",
  "note",
]);
const K5_KEYS = new Set([
  "type",
  "maxPoints",
  "grouping",
  "numerator",
  "denominator",
  "groups",
  "note",
]);
const K5_GROUPING_KEYS = new Set(["attribute", "cutoffDate"]);
const K5_GROUP_KEYS = new Set(["condition", "tiers"]);
const K5_CONDITION_KEYS = new Set(["operator", "threshold"]);
const K6_KEYS = new Set(["type", "pointsByOccurrence", "maxPoints", "note"]);
const K7_KEYS = new Set(["type", "maxPoints", "pointsPerItem", "pointsByCategory", "note"]);
const K8_KEYS = new Set(["type", "pointsByRank", "aggregation", "maxPoints", "note"]);
const K8_RANK_KEYS = new Set(["first", "second", "third", "consolation"]);
const K9_KEYS = new Set(["type", "levels", "maxPoints", "note"]);
const K9_LEVEL_KEYS = new Set(["code", "description", "points"]);
const K10_KEYS = new Set(["type", "pointsPerViolation", "note"]);
const MANUAL_ENTRY_KEYS = new Set(["type", "maxPoints", "note"]);

function validateK1(raw: Record<string, unknown>, errors: ValidationError[]): void {
  checkUnknownKeys(raw, K1_KEYS, "", errors);
  checkNumber(raw.points, "points", errors, "nonNegative");
  checkOptionalString(raw.note, "note", errors);
}

function validateK2(raw: Record<string, unknown>, errors: ValidationError[]): void {
  checkUnknownKeys(raw, K2_KEYS, "", errors);
  const maxPoints = checkNumber(raw.maxPoints, "maxPoints", errors, "nonNegative");
  checkTierList(raw.tiers, "tiers", errors, maxPoints);
  if (raw.countingRule !== undefined) {
    if (!isPlainObject(raw.countingRule)) {
      pushError(errors, "countingRule", "Luật đếm phải là một đối tượng.");
    } else {
      checkUnknownKeys(raw.countingRule, COUNTING_RULE_KEYS, "countingRule", errors);
      if (raw.countingRule.maxPerWeek !== undefined) {
        checkPositiveInteger(raw.countingRule.maxPerWeek, "countingRule.maxPerWeek", errors);
      }
    }
  }
  checkOptionalString(raw.note, "note", errors);
}

function validateK3(raw: Record<string, unknown>, errors: ValidationError[]): void {
  checkUnknownKeys(raw, K3_KEYS, "", errors);
  const maxPoints = checkNumber(raw.maxPoints, "maxPoints", errors, "nonNegative");
  checkNonEmptyString(raw.numerator, "numerator", errors);
  checkNonEmptyString(raw.denominator, "denominator", errors);
  checkOptionalRoundAggregation(raw.roundAggregation, "roundAggregation", errors);
  checkTierList(raw.tiers, "tiers", errors, maxPoints);
  checkOptionalString(raw.note, "note", errors);
}

function validateK4RatioTiers(
  sub: Record<string, unknown>,
  path: string,
  parentMaxPoints: number | undefined,
  errors: ValidationError[],
): void {
  checkNonEmptyString(sub.numerator, joinPath(path, "numerator"), errors);
  checkNonEmptyString(sub.denominator, joinPath(path, "denominator"), errors);
  checkOptionalRoundAggregation(sub.roundAggregation, joinPath(path, "roundAggregation"), errors);
  let effectiveCap = parentMaxPoints;
  if (sub.maxPoints !== undefined) {
    const subMax = checkNumber(sub.maxPoints, joinPath(path, "maxPoints"), errors, "nonNegative");
    if (subMax !== undefined && parentMaxPoints !== undefined && subMax > parentMaxPoints) {
      pushError(
        errors,
        joinPath(path, "maxPoints"),
        `Trần quy tắc con (${subMax}) không được vượt trần của hình thức (${parentMaxPoints}).`,
      );
    }
    if (subMax !== undefined) {
      effectiveCap = parentMaxPoints !== undefined ? Math.min(subMax, parentMaxPoints) : subMax;
    }
  }
  checkTierList(sub.tiers, joinPath(path, "tiers"), errors, effectiveCap);
}

function validateK4SubRule(
  item: unknown,
  path: string,
  parentMaxPoints: number | undefined,
  errors: ValidationError[],
): void {
  if (!isPlainObject(item)) {
    pushError(errors, path, "Cấu hình hình thức tham gia phải là một đối tượng.");
    return;
  }
  if (item.type !== "PASS_FAIL" && item.type !== "RATIO_TIERS") {
    const message =
      item.type === "PARTICIPATION_MODE"
        ? "Không cho phép lồng kiểu PARTICIPATION_MODE trong PARTICIPATION_MODE."
        : "Kiểu quy tắc con chỉ hỗ trợ PASS_FAIL hoặc RATIO_TIERS.";
    pushError(errors, joinPath(path, "type"), message);
    return;
  }
  checkStringArray(item.evidence, joinPath(path, "evidence"), errors);
  checkOptionalString(item.note, joinPath(path, "note"), errors);
  if (item.type === "PASS_FAIL") {
    checkUnknownKeys(item, K4_PASS_FAIL_KEYS, path, errors);
    const points = checkNumber(item.points, joinPath(path, "points"), errors, "nonNegative");
    if (points !== undefined && parentMaxPoints !== undefined && points > parentMaxPoints) {
      pushError(
        errors,
        joinPath(path, "points"),
        `Điểm hình thức (${points}) không được vượt trần (${parentMaxPoints}).`,
      );
    }
    return;
  }
  checkUnknownKeys(item, K4_RATIO_TIERS_KEYS, path, errors);
  validateK4RatioTiers(item, path, parentMaxPoints, errors);
}

function validateK4(raw: Record<string, unknown>, errors: ValidationError[]): void {
  checkUnknownKeys(raw, K4_KEYS, "", errors);
  const maxPoints = checkNumber(raw.maxPoints, "maxPoints", errors, "nonNegative");
  if (!isPlainObject(raw.modes)) {
    pushError(errors, "modes", "Danh sách hình thức phải là một đối tượng không rỗng.");
  } else {
    const entries = Object.entries(raw.modes);
    if (entries.length === 0) {
      pushError(errors, "modes", "Phải có ít nhất một hình thức tham gia.");
    }
    for (const [key, value] of entries) {
      const subPath = joinPath("modes", key);
      if (key.trim().length === 0) {
        pushError(errors, "modes", "Mã/tên hình thức không được rỗng.");
      }
      validateK4SubRule(value, subPath, maxPoints, errors);
    }
  }
  checkOptionalString(raw.note, "note", errors);
}

function validateK5Group(
  item: unknown,
  path: string,
  maxPoints: number | undefined,
  errors: ValidationError[],
): void {
  if (!isPlainObject(item)) {
    pushError(errors, path, "Mỗi nhóm quy mô phải là một đối tượng.");
    return;
  }
  checkUnknownKeys(item, K5_GROUP_KEYS, path, errors);
  if (!isPlainObject(item.condition)) {
    pushError(errors, joinPath(path, "condition"), "Điều kiện ngưỡng phải là một đối tượng.");
  } else {
    const condPath = joinPath(path, "condition");
    checkUnknownKeys(item.condition, K5_CONDITION_KEYS, condPath, errors);
    checkThresholdOperator(item.condition.operator, joinPath(condPath, "operator"), errors);
    checkNumber(item.condition.threshold, joinPath(condPath, "threshold"), errors, "positive");
  }
  checkTierList(item.tiers, joinPath(path, "tiers"), errors, maxPoints);
}

function validateK5(raw: Record<string, unknown>, errors: ValidationError[]): void {
  checkUnknownKeys(raw, K5_KEYS, "", errors);
  const maxPoints = checkNumber(raw.maxPoints, "maxPoints", errors, "nonNegative");
  if (!isPlainObject(raw.grouping)) {
    pushError(errors, "grouping", "Cấu hình phân nhóm phải là một đối tượng.");
  } else {
    checkUnknownKeys(raw.grouping, K5_GROUPING_KEYS, "grouping", errors);
    checkNonEmptyString(raw.grouping.attribute, "grouping.attribute", errors);
    checkNonEmptyString(raw.grouping.cutoffDate, "grouping.cutoffDate", errors);
  }
  checkNonEmptyString(raw.numerator, "numerator", errors);
  checkNonEmptyString(raw.denominator, "denominator", errors);
  if (!Array.isArray(raw.groups) || raw.groups.length === 0) {
    pushError(errors, "groups", "Danh sách nhóm quy mô phải là mảng không rỗng.");
  } else {
    for (let i = 0; i < raw.groups.length; i += 1) {
      validateK5Group(raw.groups[i], `groups[${i}]`, maxPoints, errors);
    }
  }
  checkOptionalString(raw.note, "note", errors);
}

function validateK6(raw: Record<string, unknown>, errors: ValidationError[]): void {
  checkUnknownKeys(raw, K6_KEYS, "", errors);
  checkNumber(raw.maxPoints, "maxPoints", errors, "nonNegative");
  if (!Array.isArray(raw.pointsByOccurrence) || raw.pointsByOccurrence.length === 0) {
    pushError(errors, "pointsByOccurrence", "Danh sách điểm theo lần phải là mảng không rỗng.");
  } else {
    for (let i = 0; i < raw.pointsByOccurrence.length; i += 1) {
      checkNumber(raw.pointsByOccurrence[i], `pointsByOccurrence[${i}]`, errors, "nonNegative");
    }
  }
  checkOptionalString(raw.note, "note", errors);
}

function validateK7ByCategory(value: unknown, errors: ValidationError[]): void {
  if (!isPlainObject(value)) {
    pushError(errors, "pointsByCategory", "Bảng đơn giá theo loại phải là một đối tượng không rỗng.");
    return;
  }
  const entries = Object.entries(value);
  if (entries.length === 0) {
    pushError(errors, "pointsByCategory", "Phải có ít nhất một loại mục.");
    return;
  }
  for (const [key, unitScore] of entries) {
    if (key.trim().length === 0) {
      pushError(errors, "pointsByCategory", "Tên loại mục không được rỗng.");
    }
    checkNumber(unitScore, joinPath("pointsByCategory", key), errors, "positive");
  }
}

function validateK7(raw: Record<string, unknown>, errors: ValidationError[]): void {
  checkUnknownKeys(raw, K7_KEYS, "", errors);
  checkNumber(raw.maxPoints, "maxPoints", errors, "nonNegative");
  const hasUniform = raw.pointsPerItem !== undefined;
  const hasByCategory = raw.pointsByCategory !== undefined;
  if (!hasUniform && !hasByCategory) {
    pushError(
      errors,
      "pointsPerItem",
      "Phải khai báo đúng một trong hai: pointsPerItem hoặc pointsByCategory.",
    );
  } else if (hasUniform && hasByCategory) {
    pushError(
      errors,
      "pointsByCategory",
      "Không được khai báo đồng thời cả pointsPerItem và pointsByCategory.",
    );
  } else if (hasUniform) {
    checkNumber(raw.pointsPerItem, "pointsPerItem", errors, "positive");
  } else {
    validateK7ByCategory(raw.pointsByCategory, errors);
  }
  checkOptionalString(raw.note, "note", errors);
}

function validateK8(raw: Record<string, unknown>, errors: ValidationError[]): void {
  checkUnknownKeys(raw, K8_KEYS, "", errors);
  const maxPoints = checkNumber(raw.maxPoints, "maxPoints", errors, "nonNegative");
  const isMax = raw.aggregation === "max";
  if (raw.aggregation !== "max" && raw.aggregation !== "sum") {
    pushError(errors, "aggregation", "Cách gộp hạng giải phải là max hoặc sum.");
  }
  if (!isPlainObject(raw.pointsByRank)) {
    pushError(errors, "pointsByRank", "Bảng điểm các hạng phải là một đối tượng.");
  } else {
    checkUnknownKeys(raw.pointsByRank, K8_RANK_KEYS, "pointsByRank", errors);
    const ranks = ["first", "second", "third", "consolation"] as const;
    for (const rank of ranks) {
      const score = checkNumber(raw.pointsByRank[rank], `pointsByRank.${rank}`, errors, "nonNegative");
      if (isMax && score !== undefined && maxPoints !== undefined && score > maxPoints) {
        pushError(
          errors,
          `pointsByRank.${rank}`,
          `Điểm hạng ${rank} (${score}) không được vượt trần (${maxPoints}) ở chế độ max.`,
        );
      }
    }
  }
  checkOptionalString(raw.note, "note", errors);
}

function validateK9Level(
  item: unknown,
  path: string,
  maxPoints: number | undefined,
  seenCodes: Set<string>,
  errors: ValidationError[],
): void {
  if (!isPlainObject(item)) {
    pushError(errors, path, "Mỗi mức định tính phải là một đối tượng.");
    return;
  }
  checkUnknownKeys(item, K9_LEVEL_KEYS, path, errors);
  const code = checkNonEmptyString(item.code, `${path}.code`, errors);
  if (code !== undefined) {
    const normalized = code.trim();
    if (seenCodes.has(normalized)) {
      pushError(errors, `${path}.code`, `Trùng mã mức "${normalized}".`);
    } else {
      seenCodes.add(normalized);
    }
  }
  checkNonEmptyString(item.description, `${path}.description`, errors);
  const points = checkNumber(item.points, `${path}.points`, errors, "nonNegative");
  if (points !== undefined && maxPoints !== undefined && points > maxPoints) {
    pushError(errors, `${path}.points`, `Điểm mức (${points}) không được vượt trần (${maxPoints}).`);
  }
}

function validateK9(raw: Record<string, unknown>, errors: ValidationError[]): void {
  checkUnknownKeys(raw, K9_KEYS, "", errors);
  const maxPoints = checkNumber(raw.maxPoints, "maxPoints", errors, "nonNegative");
  if (!Array.isArray(raw.levels) || raw.levels.length === 0) {
    pushError(errors, "levels", "Danh sách mức định tính phải là mảng không rỗng.");
  } else {
    const seenCodes = new Set<string>();
    for (let i = 0; i < raw.levels.length; i += 1) {
      validateK9Level(raw.levels[i], `levels[${i}]`, maxPoints, seenCodes, errors);
    }
  }
  checkOptionalString(raw.note, "note", errors);
}

function validateK10(raw: Record<string, unknown>, errors: ValidationError[]): void {
  checkUnknownKeys(raw, K10_KEYS, "", errors);
  checkNumber(raw.pointsPerViolation, "pointsPerViolation", errors, "positive");
  checkOptionalString(raw.note, "note", errors);
}

function validateManualEntry(raw: Record<string, unknown>, errors: ValidationError[]): void {
  checkUnknownKeys(raw, MANUAL_ENTRY_KEYS, "", errors);
  checkNumber(raw.maxPoints, "maxPoints", errors, "nonNegative");
  checkOptionalString(raw.note, "note", errors);
}

const RULE_VALIDATORS: Record<ScoringType, RuleValidator> = {
  PASS_FAIL: validateK1,
  COUNT_TIERS: validateK2,
  RATIO_TIERS: validateK3,
  PARTICIPATION_MODE: validateK4,
  UNIT_SIZE_TIERS: validateK5,
  POINTS_BY_OCCURRENCE: validateK6,
  CAPPED_PER_ITEM: validateK7,
  AWARD_RANK: validateK8,
  QUALITATIVE_LEVEL: validateK9,
  VIOLATION_DEDUCTION: validateK10,
  MANUAL_ENTRY: validateManualEntry,
};

function isScoringType(value: unknown): value is ScoringType {
  return typeof value === "string" && SCORING_TYPES.includes(value as ScoringType);
}

/**
 * Kiểm tra tính hợp lệ của tham số quy tắc chấm điểm (K1–K10 và MANUAL_ENTRY).
 * Trả về kết quả discriminated union với kiểu đã thu hẹp hoặc danh sách lỗi tiếng Việt.
 */
export function validateScoringParams(input: unknown): ValidationResult<ScoringParams> {
  if (!isPlainObject(input)) {
    return {
      valid: false,
      errors: [{ path: "", message: "Tham số chấm điểm phải là một đối tượng JSON." }],
    };
  }
  if (!isScoringType(input.type)) {
    return {
      valid: false,
      errors: [{ path: "type", message: "Kiểu quy tắc chấm điểm không hợp lệ." }],
    };
  }
  const errors: ValidationError[] = [];
  RULE_VALIDATORS[input.type](input, errors);
  if (errors.length > 0) {
    return { valid: false, errors };
  }
  return { valid: true, data: input as unknown as ScoringParams };
}
