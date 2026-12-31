import { createCondition } from "../test-data";
import type { EvidenceLink } from "../types";
import type { FeedbackItem } from "./supplement";

/** Phản hồi mẫu cho các file *.test.ts: một điều kiện bị trả lại, chưa sửa gì. */
export const DEADLINE = new Date("2027-03-31T16:59:59.999Z");
export const DRAFTED = { draftedAt: new Date("2026-12-24T00:00:00Z") };
const SUMMARY: EvidenceLink = { evidenceNames: ["completion_summary"], url: "https://drive.google.com/tong-hop" };

export function createFeedback(overrides: Partial<FeedbackItem> = {}, links: EvidenceLink[] = [SUMMARY]): FeedbackItem {
  const condition = createCondition({ entry: { links, activities: [] } });
  const section = { code: "TC1.ND2", number: 2, title: "Nội dung mẫu", conditions: [condition] };
  return {
    criterion: { code: "TC1", number: 1, title: "Tiêu chí mẫu", sections: [section] },
    section,
    condition,
    status: "needs_supplement",
    content: "Thiếu ảnh tổng hợp.",
    createdAt: new Date("2026-12-22T00:00:00Z"),
    supplementDeadline: DEADLINE,
    submittedEntry: { links: [], activities: [] },
    ...overrides,
  };
}
