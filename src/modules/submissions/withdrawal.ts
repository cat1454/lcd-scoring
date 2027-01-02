import { isRecord, isText } from "./declaration";

export const REASON_REQUIRED = "Nhập lý do rút hồ sơ.";

/** Yêu cầu rút cả hồ sơ. */
export interface Withdrawal {
  /** Lần gửi mới nhất người rút đang thấy, để không rút nhầm phần người khác vừa gửi thêm. */
  round: number;
  /** Chuỗi rỗng là chưa nhập. */
  reason: string;
}

/** Đọc dữ liệu trình duyệt gửi lên; null là sai dạng, tức không đến từ màn này. */
export function parseWithdrawal(value: unknown): Withdrawal | null {
  if (!isRecord(value) || !Number.isInteger(value.round) || !isText(value.reason)) return null;
  return { round: value.round as number, reason: value.reason.trim() };
}
