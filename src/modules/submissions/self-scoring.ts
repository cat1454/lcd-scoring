import { getDeclarationState } from "./completeness";
import { isRecord, isText } from "./declaration";
import { getItemHeading } from "./item-label";
import type { Condition } from "./types";

/** Chữ trong ô điểm theo mã điều kiện; ô chưa nhập là chuỗi rỗng. */
export type ScoreDraft = Record<string, string>;

export interface SelfScoring {
  scores: ScoreDraft;
  /** Ban Chấp hành Liên chi đoàn đã họp xét điểm tự chấm. */
  boardConfirmed: boolean;
}

/** Lỗi ô điểm theo mã điều kiện. */
export type ScoreErrors = Record<string, string>;

export const BOARD_CONFIRMATION_ERROR = "Cần xác nhận Ban Chấp hành đã họp xét trước khi gửi.";

/** Chỉ điều kiện đủ minh chứng bắt buộc mới nhập điểm; điều kiện còn thiếu giữ 0 điểm. */
export function isScorable(condition: Condition): boolean {
  return getDeclarationState(condition).status === "complete";
}

/** Lý do không nhận điểm; undefined là hợp lệ. Muốn 0 điểm thì phải nhập 0. */
export function checkScore(text: string, maxPoints: number): string | undefined {
  const value = text.trim();
  if (!value) return "Chưa nhập điểm.";
  if (!/^\d+$/.test(value)) return `Điểm phải là số nguyên từ 0 đến ${maxPoints}.`;
  return Number(value) > maxPoints ? `Vượt điểm tối đa là ${maxPoints}.` : undefined;
}

export function createScoreDraft(conditions: Condition[]): ScoreDraft {
  return Object.fromEntries(
    conditions.filter(isScorable).map(({ code, entry }) => [code, entry.selfScore?.toString() ?? ""]),
  );
}

export function validateScores(conditions: Condition[], scores: ScoreDraft): ScoreErrors {
  const errors = conditions.filter(isScorable).flatMap(({ code, maxPoints }) => {
    const error = checkScore(scores[code] ?? "", maxPoints);
    return error ? [[code, error]] : [];
  });
  return Object.fromEntries(errors);
}

/** Tổng do hệ thống cộng; ô trống, ô sai và điều kiện đang khóa tính 0. */
export function sumScores(conditions: Condition[], scores: ScoreDraft): number {
  const errors = validateScores(conditions, scores);
  return conditions
    .filter((condition) => isScorable(condition) && !(condition.code in errors))
    .reduce((total, { code }) => total + Number(scores[code]), 0);
}

/** Lý do chưa gửi được; undefined là gửi được. Còn thiếu minh chứng không phải là lỗi. */
export function checkSelfScoring(conditions: Condition[], { scores, boardConfirmed }: SelfScoring): string | undefined {
  const scorableCodes = conditions.filter(isScorable).map(({ code }) => code);
  if (Object.keys(scores).some((code) => !scorableCodes.includes(code))) {
    return "Điểm gửi lên không khớp với phần đã kê khai. Tải lại trang rồi thử lại.";
  }
  const errors = validateScores(conditions, scores);
  const invalid = conditions.find(({ code }) => code in errors);
  if (invalid) return `${getItemHeading(invalid)}: ${errors[invalid.code]}`;
  return boardConfirmed ? undefined : BOARD_CONFIRMATION_ERROR;
}

/** Đọc dữ liệu trình duyệt gửi lên; null là sai dạng, tức không đến từ màn này. */
export function parseSelfScoring(value: unknown): SelfScoring | null {
  if (!isRecord(value)) return null;
  const { scores, boardConfirmed } = value;
  if (!isRecord(scores) || Array.isArray(scores) || typeof boardConfirmed !== "boolean") return null;
  const entries = Object.entries(scores).filter((entry): entry is [string, string] => isText(entry[1]));
  return entries.length === Object.keys(scores).length ? { scores: Object.fromEntries(entries), boardConfirmed } : null;
}
