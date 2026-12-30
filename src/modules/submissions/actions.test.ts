import { beforeEach, describe, expect, it, vi } from "vitest";

const requireUser = vi.fn();
class AccessError extends Error {}

// Vitest không nạp được next-auth; ở đây chỉ cần biết người dùng có quyền hay không.
vi.mock("@/modules/auth", () => ({ AccessError, requireUser }));
vi.mock("@/prisma/db", () => ({ db: {} }));

const { checkDeclarationAction, checkSelfScoringAction } = await import("./actions");
const { listConditions } = await import("./completeness");
const { SAMPLE_BONUS } = await import("./sample-bonus");
const { SAMPLE_CRITERIA } = await import("./sample-data");
const { isScorable } = await import("./self-scoring");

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

  it("nhận bản kê khai của mục thưởng", async () => {
    expect(await checkDeclarationAction("DT2", { ...EMPTY, links: [PLAN] })).toEqual({ ok: true });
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
    ["mục thưởng Đoàn trường tự nhập", "DT1", EMPTY, /không kê khai/],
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

describe("checkSelfScoringAction", () => {
  const scorable = [...SAMPLE_CRITERIA.flatMap(listConditions), ...SAMPLE_BONUS.items].filter(isScorable);
  const scores = Object.fromEntries(scorable.map(({ code, maxPoints }) => [code, String(maxPoints)]));

  beforeEach(() => {
    requireUser.mockReset().mockResolvedValue({ role: "lcd", unitId: "khoa-a" });
  });

  it("nhận điểm đúng bằng trần khi đã xác nhận", async () => {
    expect(await checkSelfScoringAction({ scores, boardConfirmed: true })).toEqual({ ok: true });
    expect(requireUser).toHaveBeenCalledWith("lcd");
  });

  it("không có quyền thì từ chối trước khi xét dữ liệu", async () => {
    requireUser.mockRejectedValue(new AccessError("Bạn chưa đăng nhập."));
    expect(await checkSelfScoringAction(null)).toEqual({ ok: false, error: "Bạn chưa đăng nhập." });
  });

  it.each([
    ["điểm vượt trần", { scores: { ...scores, "TC1.ND1.1": "6" }, boardConfirmed: true }, /Vượt điểm tối đa/],
    ["điểm thưởng vượt trần", { scores: { ...scores, DT4: "10" }, boardConfirmed: true }, /Mục thưởng 4: Vượt điểm tối đa/],
    ["điểm của mục thưởng Đoàn trường tự nhập", { scores: { ...scores, DT1: "5" }, boardConfirmed: true }, /không khớp/],
    ["khi chưa xác nhận", { scores, boardConfirmed: false }, /xác nhận Ban Chấp hành/],
    ["dữ liệu sai dạng", { scores }, /không đúng dạng/],
  ])("từ chối %s, dù trình duyệt đã bỏ qua bước kiểm tra", async (_case, input, error) => {
    expect(await checkSelfScoringAction(input)).toEqual({ ok: false, error: expect.stringMatching(error) });
  });
});
