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
const saveDeclaration = vi.fn();
const saveScores = vi.fn();
const refresh = vi.fn();
class AccessError extends Error {}
class DraftError extends Error {}

// Vitest không nạp được next-auth; ở đây chỉ cần biết người dùng có quyền hay không.
vi.mock("@/modules/auth", () => ({ AccessError, requireUser }));
vi.mock("@/prisma/db", () => ({ db: "db" }));
vi.mock("next/cache", () => ({ refresh }));
vi.mock("./queries", () => ({ getDossierContents }));
// Phần lưu có test riêng với CSDL thật ở draft-storage.db.test.ts.
vi.mock("./draft-storage", () => ({ CRITERIA_NOT_READY: "Đoàn trường chưa chốt bộ tiêu chí.", DraftError, saveDeclaration, saveScores }));

const { checkSelfScoringAction, saveDeclarationAction, saveScoresAction } = await import("./actions");
const { isScorable } = await import("./self-scoring");

const EMPTY = { activities: [], links: [] };
const PLAN = { url: "https://drive.google.com/file/d/ke-hoach/view", evidenceNames: ["approved_plan"] };

const OWNER = { unitId: "khoa-a", accountId: "tai-khoan-a" };

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue({ role: "lcd", ...OWNER });
  getDossierContents.mockResolvedValue(CONTENTS);
  saveDeclaration.mockResolvedValue(DECLARED);
  saveScores.mockResolvedValue(undefined);
});

const SAVES = [
  ["saveDeclarationAction", () => saveDeclarationAction("TC1.ND3.3", { ...EMPTY, links: [PLAN] }), saveDeclaration],
  ["saveScoresAction", () => saveScoresAction({ "TC1.ND1.1": "" }), saveScores],
] as const;

describe.each(SAVES)("%s", (_name, run, save) => {
  it("không có quyền thì không lưu", async () => {
    requireUser.mockRejectedValue(new AccessError("Bạn chưa đăng nhập."));
    expect(await run()).toEqual({ ok: false, error: "Bạn chưa đăng nhập." });
    expect(requireUser).toHaveBeenCalledWith("lcd");
    expect(save).not.toHaveBeenCalled();
  });

  it("bị từ chối thì trả lý do, không tải lại dữ liệu trên màn", async () => {
    save.mockRejectedValue(new DraftError("Điều kiện 1.1 đã nộp."));
    expect(await run()).toEqual({ ok: false, error: "Điều kiện 1.1 đã nộp." });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("lỗi hệ thống thì báo chung, không lộ chi tiết", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    save.mockRejectedValue(new Error("mật khẩu CSDL sai"));
    expect(await run()).toEqual({ ok: false, error: "Hệ thống đang gặp lỗi. Thử lại sau ít phút." });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});

describe("lưu nháp", () => {
  it("lưu kê khai cho đơn vị đang đăng nhập, trả về bản đã lưu", async () => {
    const draft = { ...EMPTY, links: [PLAN] };
    expect(await saveDeclarationAction("TC1.ND3.3", { ...draft, unitId: "khoa-b" })).toEqual({ ok: true, entry: DECLARED });
    expect(saveDeclaration.mock.calls).toEqual([["db", OWNER, "TC1.ND3.3", draft]]);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("lưu điểm cho đơn vị đang đăng nhập, kể cả ô trống", async () => {
    expect(await saveScoresAction({ "TC1.ND1.1": "" })).toEqual({ ok: true });
    expect(saveScores.mock.calls).toEqual([["db", OWNER, { "TC1.ND1.1": "" }]]);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("dữ liệu sai dạng thì từ chối", async () => {
    const malformed = { ok: false, error: expect.stringMatching(/không đúng dạng/) };
    expect(await saveDeclarationAction("TC1.ND3.3", { links: "x" })).toEqual(malformed);
    expect(await saveScoresAction({ "TC1.ND1.1": 5 })).toEqual(malformed);
    expect(saveDeclaration).not.toHaveBeenCalled();
    expect(saveScores).not.toHaveBeenCalled();
  });
});

describe("checkSelfScoringAction", () => {
  const scorable = [...CONDITIONS, ...BONUS].filter(isScorable);
  const scores = Object.fromEntries(scorable.map(({ code, maxPoints }) => [code, String(maxPoints)]));

  it("nhận điểm đúng bằng trần khi đã xác nhận", async () => {
    expect(await checkSelfScoringAction({ scores, boardConfirmed: true })).toEqual({ ok: true });
    expect(getDossierContents.mock.calls).toEqual([["khoa-a"]]);
  });

  it("không có quyền thì từ chối trước khi đọc hồ sơ", async () => {
    requireUser.mockRejectedValue(new AccessError("Bạn chưa đăng nhập."));
    expect(await checkSelfScoringAction(null)).toEqual({ ok: false, error: "Bạn chưa đăng nhập." });
    expect(getDossierContents).not.toHaveBeenCalled();
  });

  it("báo rõ khi Đoàn trường chưa chốt bộ tiêu chí", async () => {
    getDossierContents.mockResolvedValue(null);
    const result = await checkSelfScoringAction({ scores: {}, boardConfirmed: true });
    expect(result).toEqual({ ok: false, error: expect.stringMatching(/chưa chốt bộ tiêu chí/) });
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
