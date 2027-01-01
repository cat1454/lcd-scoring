import { beforeEach, describe, expect, it, vi } from "vitest";

const DECLARED = {
  links: [{ url: "https://drive.google.com/tong-hop", evidenceNames: ["completion_summary"] }],
  activities: [],
};

const requireUser = vi.fn();
const saveDeclaration = vi.fn();
const saveScores = vi.fn();
const submitDossier = vi.fn();
const resendDossier = vi.fn();
const withdrawDossier = vi.fn();
const refresh = vi.fn();
class AccessError extends Error {}
class DraftError extends Error {}
class UnseenChangesError extends DraftError {}

// Vitest không nạp được next-auth; ở đây chỉ cần biết người dùng có quyền hay không.
vi.mock("@/modules/auth", () => ({ AccessError, requireUser }));
vi.mock("@/prisma/db", () => ({ db: "db" }));
vi.mock("next/cache", () => ({ refresh }));
// Phần lưu và gửi có test riêng với CSDL thật ở draft-storage.db.test.ts và submit-dossier.db.test.ts.
vi.mock("./draft-storage", () => ({ DraftError, saveDeclaration, saveScores, UnseenChangesError }));
vi.mock("./submit-dossier", () => ({ submitDossier }));
vi.mock("./feedback/resend-dossier", () => ({ resendDossier }));
vi.mock("./withdraw-dossier", () => ({ withdrawDossier }));

const { resendDossierAction, saveDeclarationAction, saveScoresAction, submitDossierAction, withdrawDossierAction } = await import(
  "./actions"
);

const EMPTY = { activities: [], links: [], openedVersion: "v1" };
const PLAN = { url: "https://drive.google.com/file/d/ke-hoach/view", evidenceNames: ["approved_plan"] };

const SELF_SCORING = {
  scores: { "TC1.ND1.1": "5" }, openedScores: { "TC1.ND1.1": "" }, openedDeclarations: { "TC1.ND1.1": "v1" }, boardConfirmed: true,
};
const YEAR = "2026-2027";

const USER = { unitId: "khoa-a", accountId: "tai-khoan-a" };
const OWNER = { ...USER, schoolYear: YEAR };

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue({ role: "lcd", ...USER });
  saveDeclaration.mockResolvedValue(DECLARED);
  saveScores.mockResolvedValue(undefined);
  submitDossier.mockResolvedValue({ round: 1, itemCount: 1 });
  resendDossier.mockResolvedValue({ round: 2, itemCount: 1 });
  withdrawDossier.mockResolvedValue(undefined);
});

/** Cột cuối là số lần tải lại màn khi bị từ chối: chỉ phần gửi và rút tải lại, để hiện hồ sơ người khác vừa đổi. */
const SAVES = [
  ["saveDeclarationAction", () => saveDeclarationAction(YEAR, "TC1.ND3.3", { ...EMPTY, links: [PLAN] }), saveDeclaration, 0],
  ["saveScoresAction", () => saveScoresAction(YEAR, { "TC1.ND1.1": "" }), saveScores, 0],
  ["submitDossierAction", () => submitDossierAction(YEAR, SELF_SCORING), submitDossier, 1],
  ["resendDossierAction", () => resendDossierAction(YEAR, SELF_SCORING), resendDossier, 1],
  ["withdrawDossierAction", () => withdrawDossierAction(YEAR, { round: 1, reason: "Dán nhầm link" }), withdrawDossier, 1],
] as const;

describe.each(SAVES)("%s", (_name, run, save, refreshCount) => {
  it("không có quyền thì không lưu", async () => {
    requireUser.mockRejectedValue(new AccessError("Bạn chưa đăng nhập."));
    expect(await run()).toEqual({ ok: false, error: "Bạn chưa đăng nhập." });
    expect(requireUser).toHaveBeenCalledWith("lcd");
    expect(save).not.toHaveBeenCalled();
  });

  it("bị từ chối thì trả lý do", async () => {
    save.mockRejectedValue(new DraftError("Điều kiện 1.1 đã nộp."));
    expect(await run()).toEqual({ ok: false, error: "Điều kiện 1.1 đã nộp." });
    expect(refresh).toHaveBeenCalledTimes(refreshCount);
  });

  it("lỗi hệ thống thì báo chung, không lộ chi tiết", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    save.mockRejectedValue(new Error("mật khẩu CSDL sai"));
    expect(await run()).toEqual({ ok: false, error: "Hệ thống đang gặp lỗi. Thử lại sau ít phút." });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});

describe("lưu nháp và gửi", () => {
  it("lưu kê khai cho đơn vị đang đăng nhập, trả về bản đã lưu", async () => {
    const draft = { ...EMPTY, links: [PLAN] };
    expect(await saveDeclarationAction(YEAR, "TC1.ND3.3", { ...draft, unitId: "khoa-b" })).toEqual({ ok: true, entry: DECLARED });
    expect(saveDeclaration.mock.calls).toEqual([["db", OWNER, "TC1.ND3.3", draft]]);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("lưu điểm cho đơn vị đang đăng nhập, kể cả ô trống", async () => {
    expect(await saveScoresAction(YEAR, { "TC1.ND1.1": "" })).toEqual({ ok: true });
    expect(saveScores.mock.calls).toEqual([["db", OWNER, { "TC1.ND1.1": "" }]]);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it.each([
    ["gửi", submitDossierAction, submitDossier],
    ["gửi lại", resendDossierAction, resendDossier],
  ])("%s hồ sơ của đơn vị đang đăng nhập, trả về số mục đã nộp", async (_case, send, task) => {
    expect(await send(YEAR, { ...SELF_SCORING, unitId: "khoa-b" })).toEqual({ ok: true, itemCount: 1 });
    expect(task.mock.calls).toEqual([["db", OWNER, SELF_SCORING]]);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it.each([
    ["gửi", submitDossierAction, submitDossier],
    ["gửi lại", resendDossierAction, resendDossier],
  ])("%s mà hồ sơ vừa bị người khác đổi thì đánh dấu là câu báo đã nêu chỗ đổi", async (_case, send, task) => {
    task.mockRejectedValue(new UnseenChangesError("Điều kiện 1.1: nơi khác vừa lưu 2 điểm."));
    expect(await send(YEAR, SELF_SCORING)).toEqual({
      ok: false, error: "Điều kiện 1.1: nơi khác vừa lưu 2 điểm.", hasUnseenChanges: true,
    });
  });

  it("rút hồ sơ của đơn vị đang đăng nhập; chưa có lý do thì từ chối", async () => {
    expect(await withdrawDossierAction(YEAR, { round: 1, reason: " " })).toEqual({ ok: false, error: "Nhập lý do rút hồ sơ." });
    expect(withdrawDossier).not.toHaveBeenCalled();
    expect(await withdrawDossierAction(YEAR, { round: 1, reason: " Dán nhầm link ", unitId: "khoa-b" })).toEqual({ ok: true });
    expect(withdrawDossier.mock.calls).toEqual([["db", OWNER, { round: 1, reason: "Dán nhầm link" }]]);
  });

  it("dữ liệu sai dạng thì từ chối", async () => {
    const malformed = { ok: false, error: expect.stringMatching(/không đúng dạng/) };
    expect(await saveDeclarationAction(YEAR, "TC1.ND3.3", { links: "x" })).toEqual(malformed);
    expect(await saveScoresAction(YEAR, { "TC1.ND1.1": 5 })).toEqual(malformed);
    expect(saveDeclaration).not.toHaveBeenCalled();
    expect(await submitDossierAction(YEAR, { scores: {} })).toEqual(malformed);
    expect(await resendDossierAction(YEAR, { scores: {} })).toEqual(malformed);
    expect(await withdrawDossierAction(YEAR, { reason: "Sửa" })).toEqual(malformed);
    expect(await saveScoresAction(undefined as unknown as string, {})).toEqual(malformed);
    expect(withdrawDossier).not.toHaveBeenCalled();
    expect(saveScores).not.toHaveBeenCalled();
    expect(submitDossier).not.toHaveBeenCalled();
    expect(resendDossier).not.toHaveBeenCalled();
  });
});
