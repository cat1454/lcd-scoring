import { SAMPLE_FEEDBACK, SAMPLE_SUBMITTED_AT } from "./sample-data";
import { type FeedbackItem, getSupplementState, summarizeSupplements } from "./supplement";

/**
 * Phản hồi mới nhất của từng điều kiện, theo thứ tự bộ tiêu chí.
 * Đang trả dữ liệu giả; khi nối dữ liệu thật (#23) thì chỉ thay phần thân hàm,
 * và phải lấy LCĐ từ phiên đăng nhập ở máy chủ.
 */
export async function getFeedback(): Promise<FeedbackItem[]> {
  return SAMPLE_FEEDBACK;
}

/** Thời điểm các lần gửi chưa rút. Đang trả dữ liệu giả, như trên. */
export async function getSubmissionTimes(): Promise<Date[]> {
  return SAMPLE_SUBMITTED_AT;
}

/** Số điều kiện còn phải bổ sung, hiện trên menu. */
export async function countPendingSupplements(): Promise<number> {
  const now = new Date();
  return summarizeSupplements((await getFeedback()).map((item) => getSupplementState(item, now))).pending;
}
