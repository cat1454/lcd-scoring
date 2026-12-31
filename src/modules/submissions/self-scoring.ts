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

/** Điểm của mọi điều kiện nhập được: lấy điểm đang nhập trong `edits`, chưa nhập thì lấy điểm đã lưu. */
export function createScoreDraft(conditions: Condition[], edits: ScoreDraft = {}): ScoreDraft {
  return Object.fromEntries(
    conditions.filter(isScorable).map(({ code, entry }) => [code, edits[code] ?? entry.selfScore?.toString() ?? ""]),
  );
}

/**
 * Riêng những ô đã sửa khác điểm đang lưu. Cả Ban Chấp hành dùng chung một tài khoản,
 * nên gửi cả ô chưa sửa thì sẽ ghi đè điểm người khác vừa lưu.
 */
export function pickChangedScores(conditions: Condition[], edits: ScoreDraft): ScoreDraft {
  const saved = createScoreDraft(conditions);
  return Object.fromEntries(
    Object.entries(createScoreDraft(conditions, edits)).filter(([code, text]) => text.trim() !== saved[code]),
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

/** Lỗi của các ô đã nhập, bỏ qua ô trống. */
export function validateFilledScores(conditions: Condition[], scores: ScoreDraft): ScoreErrors {
  return validateScores(conditions.filter(({ code }) => scores[code]?.trim()), scores);
}

/** Lý do chưa lưu nháp được; undefined là lưu được, kể cả khi còn ô trống. */
export function checkScoreDraft(conditions: Condition[], scores: ScoreDraft): string | undefined {
  const scorableCodes = conditions.filter(isScorable).map(({ code }) => code);
  if (Object.keys(scores).some((code) => !scorableCodes.includes(code))) {
    return "Điểm gửi lên không khớp với phần đã kê khai. Tải lại trang rồi thử lại.";
  }
  return describeFirstError(conditions, validateFilledScores(conditions, scores));
}

/** Lý do chưa gửi được; undefined là gửi được. Còn thiếu minh chứng không phải là lỗi. */
export function checkSelfScoring(conditions: Condition[], { scores, boardConfirmed }: SelfScoring): string | undefined {
  return (
    checkScoreDraft(conditions, scores) ??
    describeFirstError(conditions, validateScores(conditions, scores)) ??
    (boardConfirmed ? undefined : BOARD_CONFIRMATION_ERROR)
  );
}

function describeFirstError(conditions: Condition[], errors: ScoreErrors): string | undefined {
  const invalid = conditions.find(({ code }) => code in errors);
  return invalid && `${getItemHeading(invalid)}: ${errors[invalid.code]}`;
}

/** Đọc dữ liệu trình duyệt gửi lên; null là sai dạng, tức không đến từ màn này. */
export function parseSelfScoring(value: unknown): SelfScoring | null {
  if (!isRecord(value) || typeof value.boardConfirmed !== "boolean") return null;
  const scores = parseScores(value.scores);
  return scores && { scores, boardConfirmed: value.boardConfirmed };
}

/** Như trên, cho riêng phần điểm. */
export function parseScores(value: unknown): ScoreDraft | null {
  if (!isRecord(value) || Array.isArray(value)) return null;
  const entries = Object.entries(value).filter((entry): entry is [string, string] => isText(entry[1]));
  return entries.length === Object.keys(value).length ? Object.fromEntries(entries) : null;
}
