"use server";

import { AccessError, requireUser } from "@/modules/auth";

import { listItems } from "./completeness";
import { parseDeclaration, validateDeclaration } from "./declaration";
import { getDossierContents } from "./queries";
import { checkSelfScoring, parseSelfScoring } from "./self-scoring";
import type { Condition } from "./types";

export type CheckResult = { ok: true } | { ok: false; error: string };

const MALFORMED_INPUT = "Dữ liệu gửi lên không đúng dạng. Tải lại trang rồi thử lại.";
const CRITERIA_NOT_READY = "Đoàn trường chưa chốt bộ tiêu chí cho năm học này.";

/**
 * Chạy `findError` với các mục trong hồ sơ của LCĐ đang đăng nhập.
 * `findError` trả lý do từ chối, undefined là hợp lệ.
 */
async function checkAsLcd(subject: string, findError: (items: Condition[]) => string | undefined): Promise<CheckResult> {
  try {
    const { unitId } = await requireUser("lcd");
    const contents = await getDossierContents(unitId);
    const error = contents ? findError(listItems(contents)) : CRITERIA_NOT_READY;
    return error ? { ok: false, error } : { ok: true };
  } catch (error) {
    if (error instanceof AccessError) return { ok: false, error: error.message };
    console.error(`Lỗi khi kiểm tra ${subject}:`, error);
    return { ok: false, error: "Hệ thống đang gặp lỗi. Thử lại sau ít phút." };
  }
}

/**
 * Kiểm tra bản kê khai ở máy chủ, chưa lưu.
 * Phần lưu làm ở #89: lưu bằng toEntry(condition, draft) sau bước kiểm tra.
 * Hoạt động dùng chung với điều kiện khác (getSharedActivity) thì không ghi đè tên, ngày và link đã có.
 */
export async function checkDeclarationAction(conditionCode: string, input: unknown): Promise<CheckResult> {
  return checkAsLcd("bản kê khai", (items) => {
    const condition = items.find(({ code }) => code === conditionCode);
    if (!condition?.requiresDeclaration) {
      return "Liên chi đoàn không kê khai điều kiện này. Quay lại danh sách rồi thử lại.";
    }
    const draft = parseDeclaration(input);
    return draft ? Object.values(validateDeclaration(condition, draft))[0] : MALFORMED_INPUT;
  });
}

/**
 * Kiểm tra điểm tự chấm và xác nhận của Ban Chấp hành ở máy chủ, chưa gửi hồ sơ.
 * Phần gửi làm ở #90, sau bước kiểm tra này: xét thêm hạn nộp, ghi nhật ký,
 * và điều kiện thiếu minh chứng giữ "Chưa nộp" với 0 điểm.
 */
export async function checkSelfScoringAction(input: unknown): Promise<CheckResult> {
  return checkAsLcd("điểm tự chấm", (items) => {
    const selfScoring = parseSelfScoring(input);
    return selfScoring ? checkSelfScoring(items, selfScoring) : MALFORMED_INPUT;
  });
}
