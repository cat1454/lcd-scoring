import { describe, expect, it } from "vitest";

import { findNextUnscoredItem } from "./navigation";
import type { ReviewNavigableItem } from "./types";

const NOW = new Date("2027-08-10T10:00:00.000Z");
const BEFORE_NOW_1MS = new Date(NOW.getTime() - 1);
const INVALID_DATE = new Date("invalid");

describe("findNextUnscoredItem", () => {
  const items: ReviewNavigableItem[] = [
    { code: "1.1", status: "needs_supplement", supplementDeadline: BEFORE_NOW_1MS },
    { code: "1.2", status: "submitted" },
    { code: "1.3", status: "scored" },
    { code: "1.4", status: "approved" },
    { code: "1.5", status: "locked" },
    { code: "1.6", status: "not_submitted" },
    { code: "1.7", status: "needs_supplement", supplementDeadline: NOW },
    { code: "1.8", status: "awaiting_score" },
  ];

  it.each([
    ["bỏ qua mục đã chấm, đã khóa, chưa nộp và còn hạn bổ sung", "1.2", "1.8"],
    ["vòng lên đầu danh sách tới mục quá hạn bổ sung", "1.8", "1.1"],
    ["chọn mục phù hợp đầu tiên khi currentCode không có trong danh sách", "9.9", "1.1"],
  ])("%s", (_label, currentCode, expectedCode) => {
    expect(findNextUnscoredItem(items, currentCode, NOW)?.code).toBe(expectedCode);
  });

  it("luôn bỏ qua chính currentCode và trả null khi không còn mục đủ điều kiện hoặc now không hợp lệ", () => {
    expect(findNextUnscoredItem([{ code: "1.1", status: "submitted" }], "1.1", NOW)).toBeNull();
    expect(findNextUnscoredItem([], "1.1", NOW)).toBeNull();
    expect(findNextUnscoredItem(items, "1.2", INVALID_DATE)).toBeNull();
    expect(findNextUnscoredItem([{ code: "1.1", status: "submitted" }, { code: "1.2", status: "scored" }], "1.1", NOW)).toBeNull();
  });
});
