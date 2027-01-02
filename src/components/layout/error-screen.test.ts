import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { errorDigest, ErrorScreen } from "./error-screen";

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

it.each([undefined, "123"])("chỉ dặn gửi mã khi có mã lỗi %s", (digest) => {
  const error = Object.assign(new Error("Chi tiết nội bộ"), { digest });
  const html = renderToStaticMarkup(createElement(ErrorScreen, { error, retry: () => {}, homeHref: "/" }));
  expect(html.includes("kèm mã lỗi")).toBe(Boolean(digest));
  expect(html.includes("Mã lỗi: 123")).toBe(Boolean(digest));
  expect(html).not.toContain(error.message);
});
