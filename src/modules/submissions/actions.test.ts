import { beforeEach, describe, expect, it, vi } from "vitest";

const requireUser = vi.fn();
class AccessError extends Error {}

// Vitest không nạp được next-auth; ở đây chỉ cần biết người dùng có quyền hay không.
vi.mock("@/modules/auth", () => ({ AccessError, requireUser }));
vi.mock("@/prisma/db", () => ({ db: {} }));

const { checkDeclarationAction } = await import("./actions");

const EMPTY = { activities: [], links: [] };
const PLAN = { url: "https://drive.google.com/file/d/ke-hoach/view", evidenceNames: ["approved_plan"] };

describe("checkDeclarationAction", () => {
  beforeEach(() => {
    requireUser.mockReset().mockResolvedValue({ role: "lcd", unitId: "khoa-a" });
  });

  it("nhận bản kê khai hợp lệ, kể cả khi còn thiếu minh chứng", async () => {
    expect(await checkDeclarationAction("TC1.ND3.3", { ...EMPTY, links: [PLAN] })).toEqual({ ok: true });
    expect(requireUser).toHaveBeenCalledWith("lcd");
  });

  it("không có quyền thì từ chối trước khi xét dữ liệu", async () => {
    requireUser.mockRejectedValue(new AccessError("Bạn chưa đăng nhập."));
    expect(await checkDeclarationAction("TC1.ND3.3", null)).toEqual({ ok: false, error: "Bạn chưa đăng nhập." });
  });

  it("từ chối link không thuộc Drive kèm lý do, dù trình duyệt đã bỏ qua bước kiểm tra", async () => {
    const links = [{ ...PLAN, url: "https://evil.com/ke-hoach" }];
    expect(await checkDeclarationAction("TC1.ND3.3", { ...EMPTY, links })).toEqual({
      ok: false,
      error: expect.stringMatching(/không phải Google Drive/),
    });
  });

  it.each([
    ["điều kiện không có thật", "TC9.ND9.9", EMPTY, /không kê khai điều kiện này/],
    ["điều kiện Đoàn trường tự chấm", "TC1.ND2.2", EMPTY, /không kê khai điều kiện này/],
    ["dữ liệu sai dạng", "TC1.ND3.3", { links: "x" }, /không đúng dạng/],
  ])("từ chối %s", async (_case, code, input, error) => {
    expect(await checkDeclarationAction(code, input)).toEqual({ ok: false, error: expect.stringMatching(error) });
  });

  it("lỗi hệ thống thì báo chung, không lộ chi tiết", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    requireUser.mockRejectedValue(new Error("mật khẩu CSDL sai"));
    const result = await checkDeclarationAction("TC1.ND3.3", EMPTY);
    expect(result).toEqual({ ok: false, error: "Hệ thống đang gặp lỗi. Thử lại sau ít phút." });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});
