import { describe, expect, it } from "vitest";

import { describeTurn } from "./step-bar";

describe("describeTurn", () => {
  it("báo việc của bạn khi bước thuộc vai trò đang xem", () => {
    expect(describeTurn(2, "lcd")).toEqual({ isMine: true, text: "Việc của bạn" });
    expect(describeTurn(4, "doan-truong")).toEqual({ isMine: true, text: "Việc của bạn" });
  });

  it("nói tên bên đang phải làm khi không phải vai trò đang xem", () => {
    expect(describeTurn(4, "lcd")).toEqual({ isMine: false, text: "Việc của Đoàn trường" });
    expect(describeTurn(3, "doan-truong")).toEqual({ isMine: false, text: "Việc của Liên chi đoàn" });
  });

  it("không có lượt nào khi đã xong cả 5 bước", () => {
    expect(describeTurn(6, "lcd")).toBeUndefined();
  });
});
