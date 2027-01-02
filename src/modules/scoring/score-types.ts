/**
 * Kiểu dữ liệu đầu vào và kết quả đầu ra cho các hàm tính điểm thuần.
 */

import type { PointsByRank } from "./types";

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

/** Hạng giải hợp lệ cho kiểu K8 (Theo hạng giải). */
export type AwardRank = keyof PointsByRank;

/** Đầu vào cho kiểu K7 (Mỗi mục × điểm, có trần): truyền tổng số lượng hoặc số lượng theo loại. */
export type CappedPerItemInput =
  | { count: number; countsByCategory?: never }
  | { countsByCategory: Readonly<Record<string, number>>; count?: never };

/** Đầu vào cho kiểu K8 (Theo hạng giải). */
export interface AwardRankInput {
  ranks: readonly AwardRank[];
}

/** Đầu vào cho kiểu K9 (Mức định tính do cán bộ thẩm định chọn). */
export interface QualitativeLevelInput {
  levelCode: string | null;
}

/** Đầu vào cho kiểu K10 (Trừ điểm mỗi lần vi phạm). */
export interface ViolationDeductionInput {
  violations: number;
}

/** Đầu vào cho kiểu Nhập điểm trực tiếp (MANUAL_ENTRY). */
export interface ManualEntryInput {
  points: number;
}
