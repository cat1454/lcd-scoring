import { getDeclarationState } from "./completeness";
import { getDeclarationVersion } from "./declaration-version";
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

/** Dữ liệu màn Tự chấm gửi lên khi gửi hồ sơ. */
export interface ScoreSubmission extends SelfScoring {
  /** Điểm đang lưu mà người gửi đã thấy, để biết có ai lưu điểm khác từ đó tới nay. */
  openedScores: ScoreDraft;
  /** Như trên cho phần kê khai: `getDeclarationVersion` theo mã mục. */
  openedDeclarations: Record<string, string>;
}

/** Lỗi ô điểm theo mã điều kiện. */
export type ScoreErrors = Record<string, string>;

export const BOARD_CONFIRMATION_ERROR = "Cần xác nhận Ban Chấp hành đã họp xét trước khi gửi.";

const NOTHING_NEW =
  "Hồ sơ đã gửi, không có mục nào mới để gửi. Kê khai đủ thêm mục nào thì gửi tiếp được mục đó trước hạn nộp.";
const PAST_DEADLINE = "Đã hết hạn nộp hồ sơ. Mục có hạn riêng thì kê khai đủ rồi mới gửi được.";
const SCORE_MISMATCH = "Điểm gửi lên không khớp với phần đã kê khai. Tải lại trang rồi thử lại.";

/**
 * Mục nhập điểm và nộp được ở màn Tự chấm: đủ minh chứng bắt buộc, chưa nộp và còn hạn. Mục còn thiếu giữ 0 điểm.
 * Mục bị trả lại thì sửa điểm và gửi lại ở màn Phản hồi.
 */
export function isScorable(condition: Condition): boolean {
  return condition.status === "not_submitted" && !condition.closedReason && getDeclarationState(condition).status === "complete";
}

/** Lý do không nhận điểm; undefined là hợp lệ. Muốn 0 điểm thì phải nhập 0. */
export function checkScore(text: string, maxPoints: number): string | undefined {
  const value = text.trim();
  if (!value) return "Chưa nhập điểm.";
  if (!/^\d+$/.test(value)) return `Điểm phải là số nguyên từ 0 đến ${maxPoints}.`;
  return Number(value) > maxPoints ? `Vượt điểm tối đa là ${maxPoints}.` : undefined;
}

/** Điểm của các mục này: lấy điểm đang nhập trong `edits`, chưa nhập thì lấy điểm đã lưu. */
export function mergeScores(items: Condition[], edits: ScoreDraft = {}): ScoreDraft {
  return Object.fromEntries(items.map(({ code, entry }) => [code, edits[code] ?? entry.selfScore?.toString() ?? ""]));
}

/** Như trên, cho mọi điều kiện nhập được ở màn Tự chấm. */
export function createScoreDraft(conditions: Condition[], edits: ScoreDraft = {}): ScoreDraft {
  return mergeScores(conditions.filter(isScorable), edits);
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

/**
 * Điểm đang lưu lúc bắt đầu sửa của từng ô trong `edits`. Ô đã nhớ thì giữ nguyên dù màn tải lại: ô đang sửa không
 * hiện điểm người khác vừa lưu, nên lấy điểm mới làm điểm đã thấy thì lần gửi sẽ đè lên mà không báo.
 */
export function keepOpenedScores(items: Condition[], edits: ScoreDraft, opened: ScoreDraft): ScoreDraft {
  const added = Object.keys(edits).filter((code) => !(code in opened));
  if (added.length === 0) return opened;
  const saved = mergeScores(items);
  return { ...opened, ...Object.fromEntries(added.map((code) => [code, saved[code] ?? ""])) };
}

export function findScoreErrors(items: Condition[], scores: ScoreDraft): ScoreErrors {
  const errors = items.flatMap(({ code, maxPoints }) => {
    const error = checkScore(scores[code] ?? "", maxPoints);
    return error ? [[code, error]] : [];
  });
  return Object.fromEntries(errors);
}

export function validateScores(conditions: Condition[], scores: ScoreDraft): ScoreErrors {
  return findScoreErrors(conditions.filter(isScorable), scores);
}

/** Tổng do hệ thống cộng: mục đã nộp lấy điểm đã gửi; ô trống, ô sai và mục đang khóa tính 0. */
export function sumScores(conditions: Condition[], scores: ScoreDraft): number {
  const errors = validateScores(conditions, scores);
  return conditions.reduce((total, condition) => {
    if (!isScorable(condition)) return total + (condition.submittedScore ?? 0);
    return condition.code in errors ? total : total + Number(scores[condition.code]);
  }, 0);
}

/** Lỗi của các ô đã nhập, bỏ qua ô trống. */
export function validateFilledScores(conditions: Condition[], scores: ScoreDraft): ScoreErrors {
  return validateScores(conditions.filter(({ code }) => scores[code]?.trim()), scores);
}

/** Lý do chưa lưu nháp được; undefined là lưu được, kể cả khi còn ô trống. */
export function checkScoreDraft(conditions: Condition[], scores: ScoreDraft): string | undefined {
  const scorableCodes = conditions.filter(isScorable).map(({ code }) => code);
  if (Object.keys(scores).some((code) => !scorableCodes.includes(code))) {
    return SCORE_MISMATCH;
  }
  return describeFirstError(conditions, validateFilledScores(conditions, scores));
}

export interface SendingState {
  /** Hồ sơ có ít nhất một lần gửi chưa rút. */
  isSubmitted: boolean;
  /** Đã quá hạn nộp chung của kỳ. */
  isPastDeadline: boolean;
}

/**
 * Lý do không có gì để gửi; undefined là gửi được. Trước hạn của kỳ thì lần đầu gửi được cả khi chưa mục nào
 * đủ minh chứng; các lần sau, hoặc đã quá hạn, thì phải có mục để nộp.
 */
export function checkSendable(
  conditions: Condition[],
  { isSubmitted, isPastDeadline }: SendingState,
): string | undefined {
  if (conditions.some(isScorable)) return undefined;
  const unsent = conditions.filter(({ requiresDeclaration, status }) => requiresDeclaration && status === "not_submitted");
  if (unsent.length > 0 && unsent.every(({ closedReason }) => closedReason)) return unsent[0].closedReason;
  if (isSubmitted) return NOTHING_NEW;
  return isPastDeadline ? PAST_DEADLINE : undefined;
}

/**
 * Lý do lần gửi này sẽ đè lên điểm, hoặc nộp phần kê khai, mà người gửi chưa thấy; undefined là không có. Cả Ban Chấp
 * hành dùng chung một tài khoản, nên có thể có người sửa sau lúc màn này mở. Nêu đủ mọi chỗ đổi, mỗi chỗ một dòng,
 * vì lần gửi sau coi như người gửi đã biết. `isReady` chọn các mục nằm trong lần gửi.
 */
export function checkUnseenChanges(
  items: Condition[],
  submission: Omit<ScoreSubmission, "boardConfirmed">,
  isReady: (condition: Condition) => boolean,
): string | undefined {
  const ready = items.filter(isReady);
  // Mục người gửi định nộp mà vừa mất minh chứng thì bị bỏ lại, nên cũng phải báo.
  const expected = items.filter((item) => isReady(item) || (item.code in submission.scores && !item.closedReason));
  const scoreLines = ready.flatMap((item) => describeUnseenScore(item, submission) ?? []);
  const declarationLines = expected
    .filter(({ code, entry }) => getDeclarationVersion(entry) !== submission.openedDeclarations[code])
    .map((item) => `${getItemHeading(item)}: nơi khác vừa sửa phần kê khai.`);
  if (scoreLines.length + declarationLines.length === 0) return undefined;
  const advice =
    declarationLines.length > 0
      ? "Xem lại phần kê khai đó và ô điểm trên màn. Bấm gửi lần nữa là nộp nội dung đang lưu kèm điểm đang hiện ở đó."
      : "Xem lại ô điểm trên màn. Bấm gửi lần nữa là nộp điểm đang hiện ở đó.";
  return [...scoreLines, ...declarationLines, advice].join("\n");
}

function describeUnseenScore(
  item: Condition,
  { scores, openedScores }: Pick<ScoreSubmission, "scores" | "openedScores">,
): string | undefined {
  const saved = item.entry.selfScore?.toString() ?? "";
  if (saved === (openedScores[item.code] ?? "") || saved === scores[item.code]?.trim()) return undefined;
  return `${getItemHeading(item)}: nơi khác vừa ${saved ? `lưu ${saved} điểm` : "xóa điểm"}.`;
}

/** Lý do điểm của các mục sắp gửi hoặc xác nhận chưa đạt; undefined là đạt. */
export function checkSentScores(items: Condition[], { scores, boardConfirmed }: SelfScoring): string | undefined {
  return describeFirstError(items, findScoreErrors(items, scores)) ?? (boardConfirmed ? undefined : BOARD_CONFIRMATION_ERROR);
}

/**
 * Như trên cho lần gửi ở màn Tự chấm. Còn thiếu minh chứng không phải là lỗi:
 * điểm của mục vừa mất minh chứng hoặc đã nộp bị bỏ qua, mục đó không nằm trong lần gửi.
 */
export function checkSelfScoring(conditions: Condition[], selfScoring: SelfScoring): string | undefined {
  const declarableCodes = conditions.filter((condition) => condition.requiresDeclaration).map(({ code }) => code);
  if (Object.keys(selfScoring.scores).some((code) => !declarableCodes.includes(code))) return SCORE_MISMATCH;
  return checkSentScores(conditions.filter(isScorable), selfScoring);
}

function describeFirstError(conditions: Condition[], errors: ScoreErrors): string | undefined {
  const invalid = conditions.find(({ code }) => code in errors);
  return invalid && `${getItemHeading(invalid)}: ${errors[invalid.code]}`;
}

/** Đọc dữ liệu trình duyệt gửi lên; null là sai dạng, tức không đến từ màn này. */
export function parseSelfScoring(value: unknown): ScoreSubmission | null {
  if (!isRecord(value) || typeof value.boardConfirmed !== "boolean") return null;
  const scores = parseScores(value.scores);
  const openedScores = parseScores(value.openedScores);
  // Cùng dạng với điểm: chữ theo mã mục.
  const openedDeclarations = parseScores(value.openedDeclarations);
  if (!scores || !openedScores || !openedDeclarations) return null;
  return { scores, openedScores, openedDeclarations, boardConfirmed: value.boardConfirmed };
}

/** Như trên, cho riêng phần điểm. */
export function parseScores(value: unknown): ScoreDraft | null {
  if (!isRecord(value) || Array.isArray(value)) return null;
  const entries = Object.entries(value).filter((entry): entry is [string, string] => isText(entry[1]));
  return entries.length === Object.keys(value).length ? Object.fromEntries(entries) : null;
}
