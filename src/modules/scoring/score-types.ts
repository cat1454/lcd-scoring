/**
 * Kiểu dữ liệu đầu vào và kết quả đầu ra cho các hàm tính điểm thuần.
 */

export interface ScoreSuccess {
  ok: true;
  points: number;
}

export interface ScoreFailure {
  ok: false;
  error: string;
}

export type ScoreResult = ScoreSuccess | ScoreFailure;

/** Đầu vào cho kiểu K1 (Đạt / không đạt). */
export interface PassFailInput {
  passed: boolean;
}

/** Đầu vào cho kiểu K2 (Bậc theo số lượng): truyền số đếm hoặc danh sách ngày YYYY-MM-DD. */
export type CountTiersInput =
  | { count: number; itemDates?: never }
  | { itemDates: readonly string[]; count?: never };

/** Một cặp tử số / mẫu số cho một đợt tính tỷ lệ %. */
export interface RatioRoundInput {
  numerator: number;
  denominator: number;
}

/** Đầu vào cho kiểu K3 (Bậc theo tỷ lệ %): một đợt hoặc danh sách nhiều đợt. */
export type RatioTiersInput =
  | { numerator: number; denominator: number; rounds?: never }
  | { rounds: readonly RatioRoundInput[]; numerator?: never; denominator?: never };

/** Đầu vào cho kiểu K4 (Theo hình thức tham gia), hỗ trợ cả nhánh con K1 và K3. */
export type ParticipationModeInput =
  | { mode: null }
  | { mode: string; passed: boolean; numerator?: never; denominator?: never; rounds?: never }
  | ({ mode: string; passed?: never } & RatioTiersInput);

/** Đầu vào cho kiểu K5 (Bậc theo quy mô đơn vị). */
export interface UnitSizeTiersInput {
  unitSize: number;
  numerator: number;
  denominator: number;
}

/** Đầu vào cho kiểu K6 (Điểm theo lần thứ). */
export interface PointsByOccurrenceInput {
  occurrences: number;
}
