import { beforeEach, describe, expect, it, vi } from "vitest";

import { units } from "@/config/units";

const requireUser = vi.fn();
const publishRanking = vi.fn();
const reopenRanking = vi.fn();
const refresh = vi.fn();
class AccessError extends Error {}
class PublishError extends Error {}

vi.mock("@/modules/auth", () => ({ AccessError, requireUser }));
vi.mock("@/prisma/db", () => ({ db: "db" }));
vi.mock("next/cache", () => ({ refresh }));
vi.mock("./publish-ranking", () => ({ PublishError, publishRanking }));
vi.mock("./reopen-ranking", () => ({ reopenRanking }));

const { publishRankingAction, reopenRankingAction } = await import("./actions");
const { MALFORMED_INPUT, parsePublishInput, validateCouncilDraft } = await import("./publish-input");

const EXPECTED_LCD_UNITS = units.filter(({ kind }) => kind === "lcd").map(({ id, name }) => ({ id, name }));

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue({ role: "doan-truong", accountId: "dt-1", unitId: null });
  publishRanking.mockResolvedValue({ publishedAt: new Date("2027-08-10T02:30:00Z") });
  reopenRanking.mockResolvedValue(undefined);
});

describe("parsePublishInput", () => {
  it("chấp nhận input hợp lệ không có Hội đồng và bỏ trường thừa", () => {
    expect(parsePublishInput({ openedVersion: "v1", council: null, actorId: "gia-mao" })).toEqual({
      openedVersion: "v1",
      council: null,
    });
  });

  it("chấp nhận input hợp lệ có quyết định của Hội đồng", () => {
    expect(parsePublishInput({
      openedVersion: "v2",
      council: { unitIds: ["lcd-cntt"], reason: "Đạt giải cấp trên", actorId: "gia-mao" },
    })).toEqual({
      openedVersion: "v2",
      council: { unitIds: ["lcd-cntt"], reason: "Đạt giải cấp trên" },
    });
  });

  it.each([
    null,
    undefined,
    "v1",
    [],
    { openedVersion: "", council: null },
    { openedVersion: 123, council: null },
    { openedVersion: "v1" },
    { openedVersion: "v1", council: [] },
    { openedVersion: "v1", council: { unitIds: "lcd-cntt", reason: "ok" } },
    { openedVersion: "v1", council: { unitIds: [""], reason: "ok" } },
    { openedVersion: "v1", council: { unitIds: [1], reason: "ok" } },
    { openedVersion: "v1", council: { unitIds: ["lcd-cntt"], reason: 123 } },
  ])("từ chối dữ liệu sai dạng: %j", (input) => {
    expect(parsePublishInput(input)).toBeNull();
  });
});

describe("validateCouncilDraft", () => {
  it("báo lỗi khi chọn sai số suất hoặc bỏ trống lý do", () => {
    expect(validateCouncilDraft(1, [], "  ")).toEqual({
      selection: "Chọn đúng 1 Liên chi đoàn.",
      reason: "Nhập lý do của Hội đồng thi đua.",
    });
    expect(validateCouncilDraft(1, ["a", "b"], "Có lý do")).toEqual({
      selection: "Chọn đúng 1 Liên chi đoàn.",
    });
  });

  it("không báo lỗi khi đủ số suất và có lý do", () => {
    expect(validateCouncilDraft(2, ["a", "b"], "Biên bản họp")).toEqual({});
  });
});

describe("publishRankingAction", () => {
  it("gọi publishRanking với các đơn vị lcd và accountId của phiên rồi gọi refresh", async () => {
    const result = await publishRankingAction({ openedVersion: "v1", council: null, actorId: "gia-mao" });
    expect(result).toEqual({ ok: true });
    expect(requireUser).toHaveBeenCalledWith("doan-truong");
    expect(publishRanking).toHaveBeenCalledWith("db", EXPECTED_LCD_UNITS, {
      actorId: "dt-1",
      openedVersion: "v1",
      council: null,
    });
    expect(EXPECTED_LCD_UNITS).toHaveLength(9);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("input sai dạng thì không gọi publishRanking và không refresh", async () => {
    expect(await publishRankingAction({ openedVersion: "" })).toEqual({ ok: false, error: MALFORMED_INPUT });
    expect(publishRanking).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("AccessError và PublishError trả nguyên câu báo", async () => {
    requireUser.mockRejectedValueOnce(new AccessError("Không có quyền."));
    expect(await publishRankingAction({ openedVersion: "v1", council: null })).toEqual({
      ok: false,
      error: "Không có quyền.",
    });
    publishRanking.mockRejectedValueOnce(new PublishError("Điểm số đã thay đổi."));
    expect(await publishRankingAction({ openedVersion: "v1", council: null })).toEqual({
      ok: false,
      error: "Điểm số đã thay đổi.",
    });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("lỗi hệ thống thì ghi console.error và trả câu chung", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    publishRanking.mockRejectedValueOnce(new Error("lỗi CSDL nội bộ"));
    expect(await publishRankingAction({ openedVersion: "v1", council: null })).toEqual({
      ok: false,
      error: "Hệ thống đang gặp lỗi. Thử lại sau ít phút.",
    });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});

const REOPEN_INPUT = { periodId: "p-1", publishedAt: "2027-08-10T02:30:00.000Z", reason: "Cập nhật điểm" };

describe("reopenRankingAction", () => {
  it("gọi reopenRanking với accountId của phiên và đủ trường rồi gọi refresh", async () => {
    const result = await reopenRankingAction({ ...REOPEN_INPUT, actorId: "gia-mao" });
    expect(result).toEqual({ ok: true });
    expect(requireUser).toHaveBeenCalledWith("doan-truong");
    expect(reopenRanking).toHaveBeenCalledWith("db", { actorId: "dt-1", ...REOPEN_INPUT });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("input sai dạng hoặc thiếu trường thì không gọi reopenRanking và không refresh", async () => {
    expect(await reopenRankingAction({ reason: 123 })).toEqual({ ok: false, error: MALFORMED_INPUT });
    expect(await reopenRankingAction({ reason: "Cập nhật điểm" })).toEqual({ ok: false, error: MALFORMED_INPUT });
    expect(await reopenRankingAction({ periodId: "p-1", reason: "Cập nhật điểm" })).toEqual({ ok: false, error: MALFORMED_INPUT });
    expect(reopenRanking).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("AccessError và PublishError trả nguyên câu báo", async () => {
    requireUser.mockRejectedValueOnce(new AccessError("Không có quyền."));
    expect(await reopenRankingAction(REOPEN_INPUT)).toEqual({ ok: false, error: "Không có quyền." });
    expect(reopenRanking).not.toHaveBeenCalled();
    reopenRanking.mockRejectedValueOnce(new PublishError("Kết quả xếp loại của năm học này chưa được công bố."));
    expect(await reopenRankingAction(REOPEN_INPUT)).toEqual({
      ok: false,
      error: "Kết quả xếp loại của năm học này chưa được công bố.",
    });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("lỗi hệ thống thì ghi console.error và trả câu chung", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    reopenRanking.mockRejectedValueOnce(new Error("lỗi CSDL nội bộ"));
    expect(await reopenRankingAction(REOPEN_INPUT)).toEqual({
      ok: false,
      error: "Hệ thống đang gặp lỗi. Thử lại sau ít phút.",
    });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});
