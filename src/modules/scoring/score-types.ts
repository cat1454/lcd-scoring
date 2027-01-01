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

/** Đầu vào cho kiểu K4 (Theo hình thức tham gia). */
export type ParticipationModeInput =
  | { mode: null }
  | { mode: string; passed: boolean };
