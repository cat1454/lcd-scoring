"use server";

import { AccessError, requireUser } from "@/modules/auth";

import { findCondition } from "./completeness";
import { parseDeclaration, validateDeclaration } from "./declaration";
import { getCriteriaWithEntries } from "./queries";

export type DeclarationResult = { ok: true } | { ok: false; error: string };

const fail = (error: string): DeclarationResult => ({ ok: false, error });

/**
 * Kiểm tra bản kê khai ở máy chủ, chưa lưu.
 * Khi nối dữ liệu thật (#23) thì lưu bằng toEntry(condition, draft) sau bước kiểm tra, kèm nhật ký.
 * Hoạt động dùng chung với điều kiện khác (getSharedActivity) thì không ghi đè tên, ngày và link đã có.
 */
export async function checkDeclarationAction(conditionCode: string, input: unknown): Promise<DeclarationResult> {
  try {
    await requireUser("lcd");
    const condition = findCondition(await getCriteriaWithEntries(), conditionCode)?.condition;
    if (!condition?.requiresDeclaration) return fail("Liên chi đoàn không kê khai điều kiện này. Quay lại danh sách rồi thử lại.");

    const draft = parseDeclaration(input);
    if (!draft) return fail("Dữ liệu gửi lên không đúng dạng. Tải lại trang rồi thử lại.");
    const [error] = Object.values(validateDeclaration(condition, draft));
    return error ? fail(error) : { ok: true };
  } catch (error) {
    if (error instanceof AccessError) return fail(error.message);
    console.error("Lỗi khi kiểm tra bản kê khai:", error);
    return fail("Hệ thống đang gặp lỗi. Thử lại sau ít phút.");
  }
}
