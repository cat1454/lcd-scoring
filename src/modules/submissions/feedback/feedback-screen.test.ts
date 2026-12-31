import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFeedback, DRAFTED } from "./test-data";

// Vitest không nạp được next-auth; màn này chỉ cần biết đã qua bước kiểm tra quyền.
vi.mock("@/modules/auth", () => ({ AccessError: class extends Error {}, requireUser: vi.fn(), requirePageUser: vi.fn() }));

const getFeedback = vi.fn();
vi.mock("./queries", () => ({ getFeedback, getSubmissionTimes: async () => [new Date("2026-12-18T08:00:00Z")] }));

const { FeedbackScreen } = await import("./feedback-screen");

const INSTRUCTION = "rồi bấm Gửi lại hồ sơ";
const EXPIRED = "đã hết hạn bổ sung nên không gửi lại được";

describe("màn Phản hồi", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-30T00:00:00Z") });
    getFeedback.mockResolvedValue([createFeedback(), createFeedback(DRAFTED)]);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("còn hạn thì có nút gửi lại và hướng dẫn bấm nút", async () => {
    const html = renderToStaticMarkup(await FeedbackScreen());
    expect(html).toContain("<button");
    expect(html).toContain(INSTRUCTION);
    expect(html).not.toContain(EXPIRED);
  });

  it("mọi điều kiện quá hạn thì không có nút, cũng không bảo bấm nút", async () => {
    vi.setSystemTime(new Date("2027-04-01T00:00:00+07:00"));
    const html = renderToStaticMarkup(await FeedbackScreen());
    expect(html).not.toContain("<button");
    expect(html).not.toContain(INSTRUCTION);
    expect(html).toContain(EXPIRED);
    expect(html).toContain("Không có điều kiện nào cần bổ sung");
  });

  it("chưa có phản hồi thì nói rõ, không có nút gửi lại", async () => {
    getFeedback.mockResolvedValue([]);
    const html = renderToStaticMarkup(await FeedbackScreen());
    expect(html).toContain("chưa có phản hồi nào");
    expect(html).not.toContain("<button");
  });
});
