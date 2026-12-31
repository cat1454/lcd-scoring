import { type FeedbackItem, getSupplementState, summarizeSupplements } from "./supplement";

/**
 * Phản hồi mới nhất của từng điều kiện, theo thứ tự bộ tiêu chí.
 * Đang luôn trống; #92 thay phần thân hàm bằng dữ liệu thật và lấy LCĐ từ phiên đăng nhập ở máy chủ.
 */
export async function getFeedback(): Promise<FeedbackItem[]> {
  return [];
}

/** Thời điểm các lần gửi chưa rút. Đang luôn trống, như trên. */
export async function getSubmissionTimes(): Promise<Date[]> {
  return [];
}

/** Số điều kiện còn phải bổ sung, hiện trên menu. */
export async function countPendingSupplements(): Promise<number> {
  const now = new Date();
  return summarizeSupplements((await getFeedback()).map((item) => getSupplementState(item, now))).pending;
}
