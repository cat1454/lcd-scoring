import { createCondition } from "../test-data";
import type { Condition, EvidenceLink, Feedback } from "../types";
import type { FeedbackItem } from "./supplement";

/** Phản hồi mẫu cho các file *.test.ts: một điều kiện bị trả lại, chưa sửa gì. */
export const DEADLINE = new Date("2027-03-31T16:59:59.999Z");
export const DRAFTED = { draftedAt: new Date("2026-12-24T02:00:00Z") };
export const OVERDUE = { closedReason: "Đã hết hạn bổ sung mục này." };
const SUMMARY: EvidenceLink = { evidenceNames: ["completion_summary"], url: "https://drive.google.com/tong-hop" };

export function createReturn(createdAt = "2026-12-22T02:00:00Z", overrides: Partial<Feedback> = {}): Feedback {
  return {
    content: "Thiếu ảnh tổng hợp.",
    createdAt: new Date(createdAt),
    supplementDeadline: DEADLINE,
    reviewedEntry: { links: [], activities: [] },
    ...overrides,
  };
}

export const createNote = (createdAt: string) => createReturn(createdAt, { supplementDeadline: undefined, content: "Đã xem." });

export function createFeedback(
  condition: Partial<Condition> = {},
  { feedbacks = [createReturn()], sentAt = new Date("2026-12-18T02:00:00Z") }: Partial<FeedbackItem> = {},
): FeedbackItem {
  return {
    place: "Tiêu chí 1 · Nội dung 2 · Điều kiện 2.1",
    condition: createCondition({
      status: "needs_supplement", entry: { links: [SUMMARY], activities: [], selfScore: 3 }, ...condition,
    }),
    feedbacks,
    sentAt,
  };
}
