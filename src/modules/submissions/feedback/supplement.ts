import { getDeclarationState } from "../completeness";
import type { Condition, Feedback, ItemReview } from "../types";

/** Một điều kiện hoặc mục thưởng có phản hồi của Đoàn trường. */
export interface FeedbackItem extends ItemReview {
  /** Vị trí trong bộ tiêu chí. */
  place: string;
  /** `condition.entry` là bản kê khai hiện tại, gồm cả phần đang sửa mà chưa gửi lại. */
  condition: Condition;
}

/** Tình trạng của mục đang bị trả lại. */
export type ReturnState = "overdue" | "supplemented" | "pending";

/** `not_resent`: hết hạn mà chưa gửi lại, Đoàn trường đã chấm theo lần gửi trước. */
export type SupplementState = ReturnState | "note" | "resent" | "not_resent";

export interface SupplementSummary {
  /** Đang bị trả lại, kể cả mục đã quá hạn bổ sung. */
  returned: number;
  /** Còn hạn nhưng chưa bổ sung xong. */
  pending: number;
  /** Đã bổ sung, chờ gửi lại. */
  supplemented: number;
}

/** Lần trả lại mới nhất, bỏ qua các phản hồi chỉ để đọc viết sau đó. */
export function getLastReturn(feedbacks: Feedback[]): Feedback | undefined {
  return feedbacks.findLast(({ supplementDeadline }) => supplementDeadline);
}

/** Các phản hồi còn cần đọc: từ lần trả lại mới nhất trở đi; chưa từng bị trả lại thì lấy hết. */
export function getMessages(feedbacks: Feedback[]): Feedback[] {
  const lastReturn = getLastReturn(feedbacks);
  return lastReturn ? feedbacks.slice(feedbacks.indexOf(lastReturn)) : feedbacks;
}

/** "Đã bổ sung" là đã lưu lại phần kê khai sau khi bị trả lại và có đủ minh chứng bắt buộc. */
export function getReturnState(condition: Condition): ReturnState {
  if (condition.closedReason) return "overdue";
  return condition.draftedAt && getDeclarationState(condition).status === "complete" ? "supplemented" : "pending";
}

export function isSupplemented(condition: Condition): boolean {
  return condition.status === "needs_supplement" && getReturnState(condition) === "supplemented";
}

export function getSupplementState({ condition, feedbacks, sentAt }: FeedbackItem): SupplementState {
  if (condition.status === "needs_supplement") return getReturnState(condition);
  const lastReturn = getLastReturn(feedbacks);
  if (!lastReturn) return "note";
  return sentAt && sentAt > lastReturn.createdAt ? "resent" : "not_resent";
}

export function summarizeSupplements(states: SupplementState[]): SupplementSummary {
  const count = (...wanted: SupplementState[]) => states.filter((state) => wanted.includes(state)).length;
  return {
    returned: count("pending", "supplemented", "overdue"),
    pending: count("pending"),
    supplemented: count("supplemented"),
  };
}

/** Số mục còn hạn mà Liên chi đoàn còn phải bổ sung hoặc gửi lại. */
export function countOpenSupplements({ pending, supplemented }: SupplementSummary): number {
  return pending + supplemented;
}

/** Các việc còn phải làm, ví dụ "1 mục chưa bổ sung, 2 mục chờ gửi lại"; rỗng là không còn việc nào. */
export function describeOpenSupplements({ pending, supplemented }: SupplementSummary): string {
  const parts = [];
  if (pending > 0) parts.push(`${pending} mục chưa bổ sung`);
  if (supplemented > 0) parts.push(`${supplemented} mục chờ gửi lại`);
  return parts.join(", ");
}

/** Lý do chưa gửi lại được; undefined là gửi được. Mới bổ sung một phần vẫn gửi lại được. */
export function checkResend({ returned, pending, supplemented }: SupplementSummary): string | undefined {
  if (supplemented > 0) return undefined;
  if (returned === 0) return "Không có mục nào cần gửi lại.";
  return pending > 0
    ? "Chưa bổ sung mục nào. Bổ sung ít nhất một mục rồi gửi lại."
    : "Đã hết hạn bổ sung nên không gửi lại được.";
}
