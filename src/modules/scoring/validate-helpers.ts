import type { ThresholdOperator, ValidationError } from "./types";

const VALID_THRESHOLD_OPERATORS: readonly ThresholdOperator[] = [">=", ">", "<=", "<"];
const TIER_KEYS = new Set(["from", "to", "includeFrom", "includeTo", "equals", "points"]);

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function pushError(
  errors: ValidationError[],
  path: string,
  message: string,
): void {
  errors.push({ path, message });
}

export function joinPath(prefix: string, field: string): string {
  return prefix ? `${prefix}.${field}` : field;
}

export function checkUnknownKeys(
  raw: Record<string, unknown>,
  allowedKeys: ReadonlySet<string>,
  prefix: string,
  errors: ValidationError[],
): void {
  for (const key of Object.keys(raw)) {
    if (!allowedKeys.has(key)) {
      pushError(errors, joinPath(prefix, key), `Trường "${key}" không được hỗ trợ.`);
    }
  }
}

export function checkNonEmptyString(
  value: unknown,
  path: string,
  errors: ValidationError[],
): string | undefined {
  if (typeof value !== "string" || value.trim().length === 0) {
    pushError(errors, path, "Phải là chuỗi không rỗng.");
    return undefined;
  }
  return value;
}

export function checkOptionalString(
  value: unknown,
  path: string,
  errors: ValidationError[],
): void {
  if (value !== undefined && typeof value !== "string") {
    pushError(errors, path, "Phải là chuỗi văn bản.");
  }
}

export function checkNumber(
  value: unknown,
  path: string,
  errors: ValidationError[],
  mode: "nonNegative" | "positive",
): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    pushError(errors, path, "Phải là số hữu hạn.");
    return undefined;
  }
  if (mode === "nonNegative" && value < 0) {
    pushError(errors, path, "Phải là số không âm (>= 0).");
    return undefined;
  }
  if (mode === "positive" && value <= 0) {
    pushError(errors, path, "Phải là số dương (> 0).");
    return undefined;
  }
  return value;
}

export function checkPositiveInteger(
  value: unknown,
  path: string,
  errors: ValidationError[],
): void {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    !Number.isInteger(value) ||
    value < 1
  ) {
    pushError(errors, path, "Phải là số nguyên dương (>= 1).");
  }
}

export function checkOptionalRoundAggregation(
  value: unknown,
  path: string,
  errors: ValidationError[],
): void {
  if (value !== undefined && value !== "average") {
    pushError(errors, path, "Cách gộp nhiều đợt chỉ hỗ trợ giá trị average.");
  }
}

export function checkThresholdOperator(
  value: unknown,
  path: string,
  errors: ValidationError[],
): void {
  if (
    typeof value !== "string" ||
    !VALID_THRESHOLD_OPERATORS.includes(value as ThresholdOperator)
  ) {
    pushError(errors, path, "Toán tử ngưỡng phải thuộc một trong: >=, >, <=, <.");
  }
}

export function checkStringArray(
  value: unknown,
  path: string,
  errors: ValidationError[],
): void {
  if (!Array.isArray(value)) {
    pushError(errors, path, "Phải là mảng chuỗi.");
    return;
  }
  for (let i = 0; i < value.length; i += 1) {
    checkNonEmptyString(value[i], `${path}[${i}]`, errors);
  }
}

function checkOptionalBoolean(
  value: unknown,
  path: string,
  errors: ValidationError[],
): void {
  if (value !== undefined && typeof value !== "boolean") {
    pushError(errors, path, "Phải là giá trị boolean (true/false).");
  }
}

function checkExactTierConflict(
  raw: Record<string, unknown>,
  path: string,
  errors: ValidationError[],
): void {
  checkNumber(raw.equals, joinPath(path, "equals"), errors, "nonNegative");
  const conflictingFields = ["from", "to", "includeFrom", "includeTo"] as const;
  for (const field of conflictingFields) {
    if (raw[field] !== undefined) {
      pushError(
        errors,
        joinPath(path, field),
        "Không được khai báo cùng lúc với mốc chính xác equals.",
      );
    }
  }
}

function checkRangeTierBounds(
  raw: Record<string, unknown>,
  path: string,
  errors: ValidationError[],
): void {
  const hasFrom = raw.from !== undefined;
  const hasTo = raw.to !== undefined;
  if (!hasFrom && !hasTo) {
    pushError(errors, path, "Bậc điểm phải có equals hoặc ít nhất một biên from/to.");
    return;
  }
  const fromVal = hasFrom
    ? checkNumber(raw.from, joinPath(path, "from"), errors, "nonNegative")
    : undefined;
  const toVal = hasTo
    ? checkNumber(raw.to, joinPath(path, "to"), errors, "nonNegative")
    : undefined;
  if (fromVal !== undefined && toVal !== undefined && fromVal >= toVal) {
    pushError(errors, joinPath(path, "from"), "Biên from phải nhỏ hơn biên to.");
  }
  if (raw.includeFrom !== undefined && !hasFrom) {
    pushError(errors, joinPath(path, "includeFrom"), "Chỉ hợp lệ khi có biên from.");
  } else {
    checkOptionalBoolean(raw.includeFrom, joinPath(path, "includeFrom"), errors);
  }
  if (raw.includeTo !== undefined && !hasTo) {
    pushError(errors, joinPath(path, "includeTo"), "Chỉ hợp lệ khi có biên to.");
  } else {
    checkOptionalBoolean(raw.includeTo, joinPath(path, "includeTo"), errors);
  }
}

function checkTier(
  item: unknown,
  path: string,
  errors: ValidationError[],
  maxPoints?: number,
): void {
  if (!isPlainObject(item)) {
    pushError(errors, path, "Mỗi bậc điểm phải là một đối tượng.");
    return;
  }
  checkUnknownKeys(item, TIER_KEYS, path, errors);
  const points = checkNumber(item.points, joinPath(path, "points"), errors, "nonNegative");
  if (points !== undefined && maxPoints !== undefined && points > maxPoints) {
    pushError(
      errors,
      joinPath(path, "points"),
      `Điểm bậc (${points}) không được vượt trần (${maxPoints}).`,
    );
  }
  if (item.equals !== undefined) {
    checkExactTierConflict(item, path, errors);
  } else {
    checkRangeTierBounds(item, path, errors);
  }
}

export function checkTierList(
  value: unknown,
  path: string,
  errors: ValidationError[],
  maxPoints?: number,
): void {
  if (!Array.isArray(value) || value.length === 0) {
    pushError(errors, path, "Bảng bậc điểm phải là mảng không rỗng.");
    return;
  }
  for (let i = 0; i < value.length; i += 1) {
    checkTier(value[i], `${path}[${i}]`, errors, maxPoints);
  }
}
