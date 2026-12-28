import type { CachGopNhieuDot, LoiKiemTra, ToanTuNguong } from "./types";

const CACH_GOP_NHIEU_DOT_HOP_LE: readonly CachGopNhieuDot[] = [
  "trung_binh",
  "tong_hop",
  "min",
  "max",
];

const TOAN_TU_NGUONG_HOP_LE: readonly ToanTuNguong[] = [">=", ">", "<=", "<"];

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function pushError(
  errors: LoiKiemTra[],
  duongDan: string,
  thongBao: string,
): void {
  errors.push({ duongDan, thongBao });
}

export function joinPath(prefix: string, field: string): string {
  return prefix ? `${prefix}.${field}` : field;
}

export function checkNonEmptyString(
  value: unknown,
  path: string,
  errors: LoiKiemTra[],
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
  errors: LoiKiemTra[],
): void {
  if (value !== undefined && typeof value !== "string") {
    pushError(errors, path, "Phải là chuỗi văn bản.");
  }
}

export function checkOptionalNonEmptyString(
  value: unknown,
  path: string,
  errors: LoiKiemTra[],
): void {
  if (value !== undefined) {
    checkNonEmptyString(value, path, errors);
  }
}

export function checkNumber(
  value: unknown,
  path: string,
  errors: LoiKiemTra[],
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
  errors: LoiKiemTra[],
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

export function checkOptionalCachGopDot(
  value: unknown,
  path: string,
  errors: LoiKiemTra[],
): void {
  if (value === undefined) return;
  if (
    typeof value !== "string" ||
    !CACH_GOP_NHIEU_DOT_HOP_LE.includes(value as CachGopNhieuDot)
  ) {
    pushError(
      errors,
      path,
      "Cách gộp nhiều đợt phải thuộc một trong: trung_binh, tong_hop, min, max.",
    );
  }
}

export function checkToanTuNguong(
  value: unknown,
  path: string,
  errors: LoiKiemTra[],
): void {
  if (
    typeof value !== "string" ||
    !TOAN_TU_NGUONG_HOP_LE.includes(value as ToanTuNguong)
  ) {
    pushError(errors, path, "Toán tử ngưỡng phải thuộc một trong: >=, >, <=, <.");
  }
}

export function checkStringArray(
  value: unknown,
  path: string,
  errors: LoiKiemTra[],
  allowEmpty: boolean,
): void {
  if (!Array.isArray(value)) {
    pushError(errors, path, "Phải là mảng chuỗi.");
    return;
  }
  if (!allowEmpty && value.length === 0) {
    pushError(errors, path, "Danh sách không được rỗng.");
    return;
  }
  for (let i = 0; i < value.length; i += 1) {
    checkNonEmptyString(value[i], `${path}[${i}]`, errors);
  }
}

function checkOptionalBoolean(
  value: unknown,
  path: string,
  errors: LoiKiemTra[],
): void {
  if (value !== undefined && typeof value !== "boolean") {
    pushError(errors, path, "Phải là giá trị boolean (true/false).");
  }
}

function checkExactTierConflict(
  raw: Record<string, unknown>,
  path: string,
  errors: LoiKiemTra[],
): void {
  checkNumber(raw.bang, joinPath(path, "bang"), errors, "nonNegative");
  const conflictingFields = ["tu", "den", "baoGomTu", "baoGomDen"] as const;
  for (const field of conflictingFields) {
    if (raw[field] !== undefined) {
      pushError(
        errors,
        joinPath(path, field),
        "Không được khai báo cùng lúc với mốc chính xác bang.",
      );
    }
  }
}

function checkRangeTierBounds(
  raw: Record<string, unknown>,
  path: string,
  errors: LoiKiemTra[],
): void {
  const hasTu = raw.tu !== undefined;
  const hasDen = raw.den !== undefined;
  if (!hasTu && !hasDen) {
    pushError(errors, path, "Bậc điểm phải có bang hoặc ít nhất một biên tu/den.");
    return;
  }
  const tuVal = hasTu
    ? checkNumber(raw.tu, joinPath(path, "tu"), errors, "nonNegative")
    : undefined;
  const denVal = hasDen
    ? checkNumber(raw.den, joinPath(path, "den"), errors, "nonNegative")
    : undefined;
  if (tuVal !== undefined && denVal !== undefined && tuVal >= denVal) {
    pushError(errors, joinPath(path, "tu"), "Biên tu phải nhỏ hơn biên den.");
  }
  if (raw.baoGomTu !== undefined && !hasTu) {
    pushError(errors, joinPath(path, "baoGomTu"), "Chỉ hợp lệ khi có biên tu.");
  } else {
    checkOptionalBoolean(raw.baoGomTu, joinPath(path, "baoGomTu"), errors);
  }
  if (raw.baoGomDen !== undefined && !hasDen) {
    pushError(errors, joinPath(path, "baoGomDen"), "Chỉ hợp lệ khi có biên den.");
  } else {
    checkOptionalBoolean(raw.baoGomDen, joinPath(path, "baoGomDen"), errors);
  }
}

export function checkTier(
  item: unknown,
  path: string,
  errors: LoiKiemTra[],
  maxScore?: number,
): void {
  if (!isPlainObject(item)) {
    pushError(errors, path, "Mỗi bậc điểm phải là một đối tượng.");
    return;
  }
  const diem = checkNumber(item.diem, joinPath(path, "diem"), errors, "nonNegative");
  if (diem !== undefined && maxScore !== undefined && diem > maxScore) {
    pushError(errors, joinPath(path, "diem"), `Điểm bậc (${diem}) không được vượt trần (${maxScore}).`);
  }
  if (item.bang !== undefined) {
    checkExactTierConflict(item, path, errors);
  } else {
    checkRangeTierBounds(item, path, errors);
  }
}

export function checkTierList(
  value: unknown,
  path: string,
  errors: LoiKiemTra[],
  maxScore?: number,
): void {
  if (!Array.isArray(value) || value.length === 0) {
    pushError(errors, path, "Bảng bậc điểm phải là mảng không rỗng.");
    return;
  }
  for (let i = 0; i < value.length; i += 1) {
    checkTier(value[i], `${path}[${i}]`, errors, maxScore);
  }
}
