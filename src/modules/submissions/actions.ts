"use server";

import { AccessError, requireUser } from "@/modules/auth";

import { findCondition, listConditions } from "./completeness";
import { parseDeclaration, validateDeclaration } from "./declaration";
import { getCriteriaWithEntries } from "./queries";
import { checkSelfScoring, parseSelfScoring } from "./self-scoring";

export type CheckResult = { ok: true } | { ok: false; error: string };

const MALFORMED_INPUT = "Dữ liệu gửi lên không đúng dạng. Tải lại trang rồi thử lại.";

/** Chỉ chạy `findError` khi người dùng là LCĐ; `findError` trả lý do từ chối, undefined là hợp lệ. */
async function checkAsLcd(subject: string, findError: () => Promise<string | undefined>): Promise<CheckResult> {
  try {
    await requireUser("lcd");
    const error = await findError();
    return error ? { ok: false, error } : { ok: true };
  } catch (error) {
    if (error instanceof AccessError) return { ok: false, error: error.message };
    console.error(`Lỗi khi kiểm tra ${subject}:`, error);
    return { ok: false, error: "Hệ thống đang gặp lỗi. Thử lại sau ít phút." };
  }
}

/**
 * Kiểm tra bản kê khai ở máy chủ, chưa lưu.
 * Khi nối dữ liệu thật (#23) thì lưu bằng toEntry(condition, draft) sau bước kiểm tra, kèm nhật ký.
 * Hoạt động dùng chung với điều kiện khác (getSharedActivity) thì không ghi đè tên, ngày và link đã có.
 */
export async function checkDeclarationAction(conditionCode: string, input: unknown): Promise<CheckResult> {
  return checkAsLcd("bản kê khai", async () => {
    const condition = findCondition(await getCriteriaWithEntries(), conditionCode)?.condition;
    if (!condition?.requiresDeclaration) {
      return "Liên chi đoàn không kê khai điều kiện này. Quay lại danh sách rồi thử lại.";
    }
    const draft = parseDeclaration(input);
    return draft ? Object.values(validateDeclaration(condition, draft))[0] : MALFORMED_INPUT;
  });
}

/**
 * Kiểm tra điểm tự chấm và xác nhận của Ban Chấp hành ở máy chủ, chưa gửi hồ sơ.
 * Khi nối dữ liệu thật (#23) thì gửi sau bước kiểm tra này: xét thêm hạn nộp, ghi nhật ký,
 * và điều kiện thiếu minh chứng giữ "Chưa nộp" với 0 điểm.
 */
export async function checkSelfScoringAction(input: unknown): Promise<CheckResult> {
  return checkAsLcd("điểm tự chấm", async () => {
    const selfScoring = parseSelfScoring(input);
    if (!selfScoring) return MALFORMED_INPUT;
    return checkSelfScoring((await getCriteriaWithEntries()).flatMap(listConditions), selfScoring);
  });
}
