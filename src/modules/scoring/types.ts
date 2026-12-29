/**
 * Định nghĩa kiểu dữ liệu thuần JSON cho tham số 10 kiểu quy tắc chấm điểm (K1–K10)
 * và kiểu Nhập điểm trực tiếp (MANUAL_ENTRY).
 *
 * Tất cả trường đều đặt tên theo quy ước camelCase tiếng Anh, không dùng kiểu phi JSON
 * (Function, RegExp, Map, Set, Date, Infinity). Biên trên mở dùng `to?: number`.
 */

export const SCORING_TYPES = [
  "PASS_FAIL",
  "COUNT_TIERS",
  "RATIO_TIERS",
  "PARTICIPATION_MODE",
  "UNIT_SIZE_TIERS",
  "POINTS_BY_OCCURRENCE",
  "CAPPED_PER_ITEM",
  "AWARD_RANK",
  "QUALITATIVE_LEVEL",
  "VIOLATION_DEDUCTION",
  "MANUAL_ENTRY",
] as const;

export type ScoringType = (typeof SCORING_TYPES)[number];

/**
 * Một bậc điểm dùng chung cho K2 (số lượng), K3 (tỷ lệ %) và K5 (quy mô đơn vị).
 *
 * Quy ước mặc định khi tính điểm:
 * - `includeFrom` mặc định là `true` (tính cả biên dưới: `[from, ...`).
 * - `includeTo` mặc định là `false` (không tính biên trên: `..., to)`).
 * - Nếu giá trị đầu vào không khớp bất kỳ bậc nào trong bảng, điểm được tính là `0`.
 * - Biên trên mở để trống `to` (`undefined`), không dùng `Infinity`.
 * - Mốc bằng chính xác dùng `equals` và không đi kèm `from`/`to`/`includeFrom`/`includeTo`.
 */
export interface ScoreTier {
  from?: number;
  to?: number;
  includeFrom?: boolean;
  includeTo?: boolean;
  equals?: number;
  points: number;
}

/** K1: Đạt / không đạt. */
export interface K1Params {
  type: "PASS_FAIL";
  points: number;
  note?: string;
}

/** Luật đếm bổ sung cho K2 (ví dụ giới hạn 1 bài/tuần cho điều kiện 1.1). */
export interface CountingRule {
  maxPerWeek?: number;
}

/** K2: Bậc theo số lượng. */
export interface K2Params {
  type: "COUNT_TIERS";
  tiers: ScoreTier[];
  countingRule?: CountingRule;
  maxPoints: number;
  note?: string;
}

/** Cách gộp nhiều đợt cho K3 (trung bình cộng tỷ lệ của nhiều đợt, ví dụ điều kiện 2.1). */
export type RoundAggregation = "average";

/** K3: Bậc theo tỷ lệ %. Không giới hạn biên <= 100 để hỗ trợ mức vượt 100% (như 6.3). */
export interface K3Params {
  type: "RATIO_TIERS";
  numerator: string;
  denominator: string;
  roundAggregation?: RoundAggregation;
  tiers: ScoreTier[];
  maxPoints: number;
  note?: string;
}

/** Quy tắc con kiểu K1 trong một hình thức tham gia của K4. */
export interface PassFailMode {
  type: "PASS_FAIL";
  points: number;
  evidence: string[];
  note?: string;
}

/** Quy tắc con kiểu K3 trong một hình thức tham gia của K4 (phục vụ kết hợp K4 + K3 như 6.3). */
export interface RatioTiersMode {
  type: "RATIO_TIERS";
  numerator: string;
  denominator: string;
  roundAggregation?: RoundAggregation;
  tiers: ScoreTier[];
  maxPoints?: number;
  evidence: string[];
  note?: string;
}

/** Quy tắc con không đệ quy cho từng hình thức của K4 (cấm lồng K4 trong K4). */
export type ParticipationModeRule = PassFailMode | RatioTiersMode;

/** K4: Theo hình thức tham gia (tên/mã hình thức là chuỗi không rỗng tùy cấu hình). */
export interface K4Params {
  type: "PARTICIPATION_MODE";
  maxPoints: number;
  modes: Record<string, ParticipationModeRule>;
  note?: string;
}

export type ThresholdOperator = ">=" | ">" | "<=" | "<";

/** Điều kiện ngưỡng phân nhóm quy mô có cấu trúc. */
export interface ThresholdCondition {
  operator: ThresholdOperator;
  threshold: number;
}

/** Cấu hình thuộc tính và mốc chốt để phân nhóm đơn vị (ví dụ `member_count`, `period_open_date`). */
export interface UnitGrouping {
  attribute: string;
  cutoffDate: string;
}

/** Một nhóm quy mô kèm bảng bậc điểm riêng trong K5. */
export interface UnitSizeGroup {
  condition: ThresholdCondition;
  tiers: ScoreTier[];
}

/** K5: Bậc theo quy mô đơn vị (ví dụ điều kiện 18.1), bắt buộc khai báo `numerator` và `denominator`. */
export interface K5Params {
  type: "UNIT_SIZE_TIERS";
  maxPoints: number;
  grouping: UnitGrouping;
  numerator: string;
  denominator: string;
  groups: UnitSizeGroup[];
  note?: string;
}

/** K6: Điểm theo lần thứ (cộng dồn, cắt ở trần; ví dụ 6.1: `[1, 1, 2, 2]`). */
export interface K6Params {
  type: "POINTS_BY_OCCURRENCE";
  pointsByOccurrence: number[];
  maxPoints: number;
  note?: string;
}

/** K7 dùng đơn giá chung cho mọi mục. */
export interface K7UniformParams {
  type: "CAPPED_PER_ITEM";
  pointsPerItem: number;
  pointsByCategory?: never;
  maxPoints: number;
  note?: string;
}

/** K7 dùng bảng đơn giá theo loại mục (tên loại là chuỗi không rỗng tùy cấu hình). */
export interface K7CategorizedParams {
  type: "CAPPED_PER_ITEM";
  pointsPerItem?: never;
  pointsByCategory: Record<string, number>;
  maxPoints: number;
  note?: string;
}

/** K7: Mỗi mục × điểm, có trần (bắt buộc chọn đúng 1 trong 2 cách cấu hình đơn giá). */
export type K7Params = K7UniformParams | K7CategorizedParams;

export interface PointsByRank {
  first: number;
  second: number;
  third: number;
  consolation: number;
}

export type RankAggregation = "max" | "sum";

/** K8: Theo hạng giải (Nhất, Nhì, Ba, Khuyến khích). */
export interface K8Params {
  type: "AWARD_RANK";
  pointsByRank: PointsByRank;
  aggregation: RankAggregation;
  maxPoints: number;
  note?: string;
}

export interface QualitativeLevel {
  code: string;
  description: string;
  points: number;
}

/** K9: Mức định tính do cán bộ thẩm định chọn (ví dụ 9.1). */
export interface K9Params {
  type: "QUALITATIVE_LEVEL";
  levels: QualitativeLevel[];
  maxPoints: number;
  note?: string;
}

/** K10: Trừ điểm mỗi lần vi phạm (theo Q6, không tự thêm danh mục lỗi hay trường thừa). */
export interface K10Params {
  type: "VIOLATION_DEDUCTION";
  pointsPerViolation: number;
  note?: string;
}

/** Nhập điểm trực tiếp (dự phòng cho quy tắc mới chưa mô hình hóa). */
export interface ManualEntryParams {
  type: "MANUAL_ENTRY";
  maxPoints: number;
  note?: string;
}

export type ScoringParams =
  | K1Params
  | K2Params
  | K3Params
  | K4Params
  | K5Params
  | K6Params
  | K7Params
  | K8Params
  | K9Params
  | K10Params
  | ManualEntryParams;

export interface ValidationError {
  path: string;
  message: string;
}

export type ValidationResult<T> =
  | { valid: true; data: T }
  | { valid: false; errors: ValidationError[] };
