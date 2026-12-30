"use server";

import { AccessError, requireUser } from "@/modules/auth";

import { getFeedback } from "./queries";
import { checkResend, getSupplementState, summarizeSupplements } from "./supplement";

export type ResendResult = { ok: true } | { ok: false; error: string };

/**
 * Kiểm tra ở máy chủ xem có gửi lại được không, chưa gửi thật.
 * Khi nối dữ liệu thật (#23) thì gửi các điều kiện "đã bổ sung" sau bước kiểm tra này, kèm nhật ký.
 */
export async function checkResendAction(): Promise<ResendResult> {
  try {
    await requireUser("lcd");
    const now = new Date();
    const states = (await getFeedback()).map((item) => getSupplementState(item, now));
    const error = checkResend(summarizeSupplements(states));
    return error ? { ok: false, error } : { ok: true };
  } catch (error) {
    if (error instanceof AccessError) return { ok: false, error: error.message };
    console.error("Lỗi khi kiểm tra gửi lại hồ sơ:", error);
    return { ok: false, error: "Hệ thống đang gặp lỗi. Thử lại sau ít phút." };
  }
}
