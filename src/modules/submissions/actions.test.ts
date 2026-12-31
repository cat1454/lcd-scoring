import { beforeEach, describe, expect, it, vi } from "vitest";

import { createCondition } from "./test-data";

/** Mỗi loại có đủ mục đã khai xong, mục chưa khai và mục Đoàn trường chấm. */
const DECLARED = {
  links: [{ url: "https://drive.google.com/tong-hop", evidenceNames: ["completion_summary"] }],
  activities: [],
};
const CONDITIONS = [
  createCondition({ code: "TC1.ND1.1", number: "1.1", maxPoints: 5, entry: DECLARED }),
  createCondition({ code: "TC1.ND3.3", number: "3.3", requiredEvidence: ["approved_plan", "summary_report"] }),
  createCondition({ code: "TC1.ND2.2", number: "2.2", requiresDeclaration: false, requiredEvidence: [] }),
];
const BONUS = [
  createCondition({ code: "DT1", kind: "bonus", number: "1", requiresDeclaration: false, requiredEvidence: [] }),
  createCondition({ code: "DT2", kind: "bonus", number: "2", maxPoints: 21 }),
  createCondition({ code: "DT4", kind: "bonus", number: "4", maxPoints: 9, entry: DECLARED }),
];
const section = { code: "TC1.ND3", number: 3, title: "Nội dung mẫu", conditions: CONDITIONS };
const CONTENTS = {
  criteria: [{ code: "TC1", number: 1, title: "Tiêu chí mẫu", sections: [section] }],
  bonus: { items: BONUS, cap: 168 },
};

const requireUser = vi.fn();
const getDossierContents = vi.fn();
class AccessError extends Error {}

// Vitest không nạp được next-auth; ở đây chỉ cần biết người dùng có quyền hay không.
vi.mock("@/modules/auth", () => ({ AccessError, requireUser }));
vi.mock("./queries", () => ({ getDossierContents }));

const { checkDeclarationAction, checkSelfScoringAction } = await import("./actions");
const { isScorable } = await import("./self-scoring");

const EMPTY = { activities: [], links: [] };
const PLAN = { url: "https://drive.google.com/file/d/ke-hoach/view", evidenceNames: ["approved_plan"] };

beforeEach(() => {
  requireUser.mockReset().mockResolvedValue({ role: "lcd", unitId: "khoa-a" });
  getDossierContents.mockReset().mockResolvedValue(CONTENTS);
});

describe.each([
  ["checkDeclarationAction", () => checkDeclarationAction("TC1.ND3.3", EMPTY)],
  ["checkSelfScoringAction", () => checkSelfScoringAction({ scores: {}, boardConfirmed: true })],
])("%s đọc hồ sơ", (_name, run) => {
  it("chỉ của Liên chi đoàn đang đăng nhập", async () => {
    await run();
    expect(getDossierContents.mock.calls).toEqual([["khoa-a"]]);
  });

  it("chưa đăng nhập thì không đọc", async () => {
    requireUser.mockRejectedValue(new AccessError("Bạn chưa đăng nhập."));
    await run();
    expect(getDossierContents).not.toHaveBeenCalled();
  });

  it("báo rõ khi Đoàn trường chưa chốt bộ tiêu chí", async () => {
    getDossierContents.mockResolvedValue(null);
    expect(await run()).toEqual({ ok: false, error: expect.stringMatching(/chưa chốt bộ tiêu chí/) });
  });
});

describe("checkDeclarationAction", () => {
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
  const scorable = [...CONDITIONS, ...BONUS].filter(isScorable);
  const scores = Object.fromEntries(scorable.map(({ code, maxPoints }) => [code, String(maxPoints)]));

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
