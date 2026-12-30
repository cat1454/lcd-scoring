import { getDeclarationState, type LocatedCondition } from "../completeness";
import type { EntryStatus } from "../dossier-status";
import type { ConditionEntry } from "../types";

/**
 * Phản hồi mới nhất của Đoàn trường cho một điều kiện.
 * `condition.entry` là bản kê khai hiện tại, gồm cả phần đang sửa mà chưa gửi lại.
 */
export interface FeedbackItem extends LocatedCondition {
  status: EntryStatus;
  content: string;
  createdAt: Date;
  /** Có là trả lại để bổ sung; không có là phản hồi chỉ để đọc. */
  supplementDeadline?: Date;
  /** Bản kê khai Đoàn trường đã xem khi phản hồi. */
  submittedEntry: ConditionEntry;
  /** Lần sửa gần nhất sau khi bị trả lại, chưa gửi. */
  draftedAt?: Date;
}

export type SupplementState = "note" | "resent" | "overdue" | "supplemented" | "pending";

export interface SupplementSummary {
  /** Đang bị trả lại, kể cả điều kiện đã quá hạn bổ sung. */
  returned: number;
  /** Còn hạn nhưng chưa bổ sung xong. */
  pending: number;
  /** Đã bổ sung, chờ gửi lại. */
  supplemented: number;
}

/** "Đã bổ sung" là đã sửa sau khi bị trả lại và có đủ minh chứng bắt buộc. */
export function getSupplementState(item: FeedbackItem, now: Date): SupplementState {
  if (!item.supplementDeadline) return "note";
  if (item.status !== "needs_supplement") return "resent";
  if (now > item.supplementDeadline) return "overdue";
  return item.draftedAt && getDeclarationState(item.condition).status === "complete" ? "supplemented" : "pending";
}

export function summarizeSupplements(states: SupplementState[]): SupplementSummary {
  const count = (...wanted: SupplementState[]) => states.filter((state) => wanted.includes(state)).length;
  return {
    returned: count("pending", "supplemented", "overdue"),
    pending: count("pending"),
    supplemented: count("supplemented"),
  };
}

/** Còn điều kiện bổ sung hoặc gửi lại được, tức chưa quá hạn hết. */
export function hasOpenSupplement({ pending, supplemented }: SupplementSummary): boolean {
  return pending + supplemented > 0;
}

/** Lý do chưa gửi lại được; undefined là gửi được. Mới bổ sung một phần vẫn gửi lại được. */
export function checkResend({ returned, pending, supplemented }: SupplementSummary): string | undefined {
  if (supplemented > 0) return undefined;
  if (returned === 0) return "Không có điều kiện nào cần gửi lại.";
  return pending > 0
    ? "Chưa bổ sung điều kiện nào. Bổ sung ít nhất một điều kiện rồi gửi lại."
    : "Đã hết hạn bổ sung nên không gửi lại được.";
}
