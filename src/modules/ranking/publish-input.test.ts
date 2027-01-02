import { describe, expect, it } from "vitest";

import { MAX_REOPEN_REASON_LENGTH, parseReopenInput, validateReopenReason } from "./publish-input";

const VALID_REOPEN = {
  periodId: "p-1",
  publishedAt: "2027-08-10T02:30:00.000Z",
  reason: "  Cập nhật điểm  ",
};

describe("parseReopenInput", () => {
  it("giữ lại periodId, publishedAt, reason hợp lệ và bỏ trường thừa", () => {
    expect(parseReopenInput({ ...VALID_REOPEN, extra: true })).toEqual(VALID_REOPEN);
  });

  it.each([
    null,
    undefined,
    [],
    "lý do",
    {},
    { publishedAt: VALID_REOPEN.publishedAt, reason: "ok" },
    { ...VALID_REOPEN, periodId: "" },
    { ...VALID_REOPEN, periodId: "   " },
    { ...VALID_REOPEN, periodId: 123 },
    { periodId: VALID_REOPEN.periodId, reason: "ok" },
    { ...VALID_REOPEN, publishedAt: "" },
    { ...VALID_REOPEN, publishedAt: "   " },
    { ...VALID_REOPEN, publishedAt: 123 },
    { periodId: VALID_REOPEN.periodId, publishedAt: VALID_REOPEN.publishedAt },
    { ...VALID_REOPEN, reason: 123 },
  ])("trả null khi dữ liệu sai hình dạng hoặc thiếu trường: %j", (input) => {
    expect(parseReopenInput(input)).toBeNull();
  });
});

describe("validateReopenReason", () => {
  it("từ chối lý do rỗng hoặc chỉ có khoảng trắng", () => {
    expect(validateReopenReason("")).toBe("Nhập lý do mở lại kết quả xếp loại.");
    expect(validateReopenReason("   \n\t  ")).toBe("Nhập lý do mở lại kết quả xếp loại.");
  });

  it("chấp nhận lý do đúng biên 1000 ký tự và từ chối từ 1001 ký tự", () => {
    const exact = "a".repeat(MAX_REOPEN_REASON_LENGTH);
    expect(validateReopenReason("Cập nhật điểm sau rà soát")).toBeUndefined();
    expect(validateReopenReason(exact)).toBeUndefined();
    expect(validateReopenReason(`  ${exact}  `)).toBeUndefined();
    expect(validateReopenReason("a".repeat(MAX_REOPEN_REASON_LENGTH + 1))).toBe(
      `Lý do mở lại không quá ${MAX_REOPEN_REASON_LENGTH} ký tự.`,
    );
  });
});
