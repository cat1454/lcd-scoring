import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { FeedbackItem } from "./supplement";
import { createFeedback, createNote, createReturn, DRAFTED, OVERDUE } from "./test-data";

// Vitest không nạp được next-auth và CSDL; màn này chỉ cần biết đã qua bước kiểm tra quyền.
vi.mock("@/modules/auth", () => ({ requirePageUser: async () => ({ unitId: "khoa-a" }) }));
vi.mock("../actions", () => ({ resendDossierAction: vi.fn() }));

const getFeedback = vi.fn();
vi.mock("./queries", () => ({ getFeedback }));

const { FeedbackScreen } = await import("./feedback-screen");

const pending = createFeedback();
const supplemented = createFeedback({ ...DRAFTED, code: "TC1.ND2.2", number: "2.2" });
const overdue = createFeedback({ ...OVERDUE, code: "TC1.ND2.3" });

async function render(...items: FeedbackItem[]) {
  getFeedback.mockResolvedValue({
    items, sendings: [{ round: 1, submittedAt: new Date("2026-12-18T02:00:00Z") }], schoolYear: "2026-2027",
  });
  return renderToStaticMarkup(await FeedbackScreen());
}

describe("màn Phản hồi", () => {
  beforeEach(() => {
    getFeedback.mockReset();
  });

  it("đã bổ sung một phần: gửi lại được, có ô điểm và ô xác nhận, báo số mục còn lại", async () => {
    const html = await render(pending, supplemented);
    expect(getFeedback).toHaveBeenCalledWith("khoa-a");
    expect(html).toContain("<button");
    expect(html).toContain("Điểm tự chấm điều kiện 2.2, tối đa 3");
    expect(html).not.toContain("Điểm tự chấm điều kiện 2.1");
    expect(html).toContain("đã họp xét điểm tự chấm");
    expect(html).toContain("Còn 1 mục chưa bổ sung");
    expect(html).toContain("Hồ sơ được trả lại để bổ sung · 1 mục chưa bổ sung, 1 mục chờ gửi lại");
    expect(html).toContain("Quá hạn mà chưa gửi lại thì phần đã sửa không được tính");
  });

  it("đã bổ sung hết thì tiêu đề nhắc còn phải gửi lại", async () => {
    const html = await render(supplemented);
    expect(html).toContain("Hồ sơ được trả lại để bổ sung · 1 mục chờ gửi lại");
    expect(html).not.toContain("0 mục");
  });

  it("chưa bổ sung mục nào thì nói rõ, chưa có nút gửi lại", async () => {
    const html = await render(pending);
    expect(html).not.toContain("chờ gửi lại");
    expect(html).toContain("Chưa bổ sung mục nào");
    expect(html).not.toContain("<button");
  });

  it("mọi mục quá hạn thì không có nút, cũng không bảo bổ sung", async () => {
    const html = await render(overdue);
    expect(html).not.toContain("<button");
    expect(html).not.toContain("Bổ sung các mục bên dưới");
    expect(html).toContain("đã hết hạn bổ sung nên không gửi lại được");
    expect(html).toContain("Không có mục nào cần bổ sung");
  });

  it("chưa có phản hồi thì nói rõ, không có nút gửi lại", async () => {
    const html = await render();
    expect(html).toContain("chưa có phản hồi nào");
    expect(html).not.toContain("<button");
  });

  it("phản hồi viết thêm sau lần trả lại hiện cùng lời trả lại", async () => {
    const html = await render(createFeedback({}, { feedbacks: [createReturn(), createNote("2026-12-23T02:00:00Z")] }));
    expect(html).toContain("Thiếu ảnh tổng hợp.");
    expect(html).toContain("Đã xem.");
    expect(html).toContain("Chưa bổ sung");
  });
});
