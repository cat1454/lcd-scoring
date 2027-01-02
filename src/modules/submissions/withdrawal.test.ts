import { describe, expect, it } from "vitest";

import { parseWithdrawal } from "./withdrawal";

describe("parseWithdrawal", () => {
  it("đọc đúng dạng, bỏ khoảng trắng hai đầu lý do và trường lạ", () => {
    expect(parseWithdrawal({ round: 2, reason: "  Dán nhầm link \n", unitId: "khoa-b" })).toEqual({
      round: 2, reason: "Dán nhầm link",
    });
  });

  it("giữ lý do trống để báo đúng lỗi", () => {
    expect(parseWithdrawal({ round: 1, reason: " \n" })).toEqual({ round: 1, reason: "" });
  });

  it.each([
    ["rỗng", null],
    ["thiếu lần gửi", { reason: "Sửa" }],
    ["lần gửi không phải số nguyên", { round: 1.5, reason: "Sửa" }],
    ["lý do không phải chữ", { round: 1, reason: 1 }],
  ])("từ chối dữ liệu %s", (_case, input) => {
    expect(parseWithdrawal(input)).toBeNull();
  });
});
