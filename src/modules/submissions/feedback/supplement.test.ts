import { describe, expect, it } from "vitest";

import { checkResend, getMessages, getSupplementState, summarizeSupplements } from "./supplement";
import { createFeedback, createNote, createReturn, DRAFTED, OVERDUE } from "./test-data";

const NO_EVIDENCE = { entry: { links: [], activities: [] } };

describe("getSupplementState", () => {
  it.each([
    ["chưa sửa là chưa bổ sung, dù bản đã gửi có đủ minh chứng", {}, "pending"],
    ["đã sửa và đủ minh chứng là đã bổ sung", DRAFTED, "supplemented"],
    ["đã sửa nhưng còn thiếu minh chứng vẫn là chưa bổ sung", { ...DRAFTED, ...NO_EVIDENCE }, "pending"],
    ["hết hạn thì là quá hạn dù đã sửa xong", { ...DRAFTED, ...OVERDUE }, "overdue"],
  ] as const)("%s", (_case, condition, expected) => {
    expect(getSupplementState(createFeedback(condition))).toBe(expected);
  });

  it("đã nộp sau lần trả lại là đã gửi lại, kể cả khi Đoàn trường đã chấm", () => {
    const resent = { sentAt: new Date("2026-12-25T02:00:00Z") };
    expect(getSupplementState(createFeedback({ status: "submitted" }, resent))).toBe("resent");
    expect(getSupplementState(createFeedback({ status: "scored" }, resent))).toBe("resent");
  });

  it("quá hạn chưa gửi lại mà Đoàn trường đã chấm thì không phải là đã gửi lại", () => {
    expect(getSupplementState(createFeedback({ status: "scored" }))).toBe("not_resent");
  });

  it("phản hồi không có hạn viết sau lần trả lại không che mất lần trả lại", () => {
    const feedbacks = [createReturn(), createNote("2026-12-23T02:00:00Z")];
    expect(getSupplementState(createFeedback(DRAFTED, { feedbacks }))).toBe("supplemented");
    expect(getSupplementState(createFeedback({ status: "scored" }, { feedbacks }))).toBe("not_resent");
  });

  it("chưa từng bị trả lại thì phản hồi chỉ để đọc", () => {
    const feedbacks = [createNote("2026-12-23T02:00:00Z")];
    expect(getSupplementState(createFeedback({ status: "submitted" }, { feedbacks }))).toBe("note");
  });
});

describe("getMessages", () => {
  it("lấy từ lần trả lại mới nhất, kèm phản hồi viết sau đó", () => {
    const last = createReturn("2026-12-26T02:00:00Z");
    const note = createNote("2026-12-27T02:00:00Z");
    expect(getMessages([createReturn(), createNote("2026-12-23T02:00:00Z"), last, note])).toEqual([last, note]);
  });

  it("chưa từng bị trả lại thì lấy mọi phản hồi", () => {
    const notes = [createNote("2026-12-23T02:00:00Z"), createNote("2026-12-24T02:00:00Z")];
    expect(getMessages(notes)).toEqual(notes);
  });
});

describe("summarizeSupplements", () => {
  it("đếm mục đang bị trả lại, không đếm mục chỉ có phản hồi để đọc, đã gửi lại hoặc đã chấm", () => {
    const states = ["pending", "supplemented", "overdue", "note", "resent", "not_resent", "pending"] as const;
    expect(summarizeSupplements([...states])).toEqual({ returned: 4, pending: 2, supplemented: 1 });
  });

  it("chưa có phản hồi nào thì mọi số là 0", () => {
    expect(summarizeSupplements([])).toEqual({ returned: 0, pending: 0, supplemented: 0 });
  });
});

describe("checkResend", () => {
  it.each([
    ["đã bổ sung hết thì gửi lại được", { returned: 2, pending: 0, supplemented: 2 }, undefined],
    ["còn mục chưa bổ sung vẫn gửi lại được", { returned: 2, pending: 1, supplemented: 1 }, undefined],
    ["chưa bổ sung mục nào", { returned: 2, pending: 2, supplemented: 0 }, "Chưa bổ sung mục nào. Bổ sung ít nhất một mục rồi gửi lại."],
    ["mọi mục đã quá hạn", { returned: 1, pending: 0, supplemented: 0 }, "Đã hết hạn bổ sung nên không gửi lại được."],
    ["không có mục nào bị trả lại", { returned: 0, pending: 0, supplemented: 0 }, "Không có mục nào cần gửi lại."],
  ])("%s", (_case, summary, expected) => {
    expect(checkResend(summary)).toBe(expected);
  });
});
