import { describe, expect, it } from "vitest";

import { checkResend, getSupplementState, summarizeSupplements } from "./supplement";
import { createFeedback, DEADLINE, DRAFTED } from "./test-data";

const NOW = new Date("2026-12-30T00:00:00Z");

describe("getSupplementState", () => {
  it("chưa sửa sau khi bị trả lại là chưa bổ sung, dù bản đã gửi có đủ minh chứng", () => {
    expect(getSupplementState(createFeedback(), NOW)).toBe("pending");
  });

  it("đã sửa và đủ minh chứng là đã bổ sung", () => {
    expect(getSupplementState(createFeedback(DRAFTED), NOW)).toBe("supplemented");
  });

  it("đã sửa nhưng còn thiếu minh chứng vẫn là chưa bổ sung", () => {
    expect(getSupplementState(createFeedback(DRAFTED, []), NOW)).toBe("pending");
  });

  it("đúng lúc hết hạn vẫn bổ sung được, sau đó là quá hạn dù đã sửa xong", () => {
    expect(getSupplementState(createFeedback(DRAFTED), DEADLINE)).toBe("supplemented");
    expect(getSupplementState(createFeedback(DRAFTED), new Date(DEADLINE.getTime() + 1))).toBe("overdue");
  });

  it("đã gửi lại thì không còn chờ bổ sung, kể cả khi đã qua hạn", () => {
    const resent = createFeedback({ status: "submitted" });
    expect(getSupplementState(resent, new Date(DEADLINE.getTime() + 1))).toBe("resent");
  });

  it("phản hồi không có hạn bổ sung chỉ để đọc", () => {
    expect(getSupplementState(createFeedback({ status: "submitted", supplementDeadline: undefined }), NOW)).toBe("note");
  });
});

describe("summarizeSupplements", () => {
  it("đếm điều kiện đang bị trả lại, không đếm phản hồi chỉ để đọc và điều kiện đã gửi lại", () => {
    expect(summarizeSupplements(["pending", "supplemented", "overdue", "note", "resent", "pending"])).toEqual({
      returned: 4,
      pending: 2,
      supplemented: 1,
    });
  });

  it("chưa có phản hồi nào thì mọi số là 0", () => {
    expect(summarizeSupplements([])).toEqual({ returned: 0, pending: 0, supplemented: 0 });
  });
});

describe("checkResend", () => {
  it("cho gửi lại khi đã bổ sung hết", () => {
    expect(checkResend({ returned: 2, pending: 0, supplemented: 2 })).toBeUndefined();
  });

  it("cho gửi lại phần đã bổ sung khi còn điều kiện chưa bổ sung", () => {
    expect(checkResend({ returned: 2, pending: 1, supplemented: 1 })).toBeUndefined();
  });

  it("không cho gửi lại khi chưa bổ sung điều kiện nào", () => {
    expect(checkResend({ returned: 2, pending: 2, supplemented: 0 })).toMatch(/chưa bổ sung điều kiện nào/i);
  });

  it("không cho gửi lại khi mọi điều kiện đã quá hạn", () => {
    expect(checkResend({ returned: 1, pending: 0, supplemented: 0 })).toMatch(/hết hạn bổ sung/);
  });

  it("không cho gửi lại khi không có điều kiện nào bị trả lại", () => {
    expect(checkResend({ returned: 0, pending: 0, supplemented: 0 })).toMatch(/không có điều kiện nào/i);
  });
});
