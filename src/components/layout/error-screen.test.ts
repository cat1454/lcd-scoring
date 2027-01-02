import { describe, expect, it } from "vitest";

import { errorDigest } from "./error-screen";

describe("mã lỗi hiện cho người dùng", () => {
  it("lấy mã Next.js gắn cho lỗi ở máy chủ", () => {
    expect(errorDigest(Object.assign(new Error("x"), { digest: "3499773652" }))).toBe("3499773652");
  });

  it.each([
    ["lỗi không có mã", new Error("x")],
    ["mã rỗng", Object.assign(new Error("x"), { digest: "" })],
    ["mã không phải chuỗi", Object.assign(new Error("x"), { digest: 12 })],
    ["giá trị ném ra không phải Error", { digest: "abc" }],
    ["chuỗi", "lỗi"],
  ])("%s thì không hiện mã", (_label, error) => {
    expect(errorDigest(error)).toBeUndefined();
  });
});
