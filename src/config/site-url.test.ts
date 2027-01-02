import { describe, expect, it, vi } from "vitest";

import { parseSiteUrl } from "./site-url";

describe("địa chỉ gốc của trang", () => {
  it("nhận địa chỉ https và http", () => {
    expect(parseSiteUrl("https://lcd.example.vn")?.origin).toBe("https://lcd.example.vn");
    expect(parseSiteUrl(" http://127.0.0.1:3100 ")?.origin).toBe("http://127.0.0.1:3100");
  });

  it("chỉ lấy địa chỉ gốc, bỏ thông tin đăng nhập, đường dẫn và tham số", () => {
    expect(parseSiteUrl("https://user:pass@lcd.example.vn:4430/dang-nhap?key=x#y")?.href).toBe(
      "https://lcd.example.vn:4430/",
    );
  });

  it.each([undefined, "", "   ", "ftp://lcd.example.vn"])("bỏ qua giá trị %j", (value) => {
    expect(parseSiteUrl(value)).toBeUndefined();
  });

  it("giá trị không phải địa chỉ thì cảnh báo, không làm hỏng build", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(parseSiteUrl("lcd.example.vn")).toBeUndefined();
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0].join(" ")).not.toContain("lcd.example.vn");
    warn.mockRestore();
  });
});
