import { describe, expect, it } from "vitest";

import { AccessError, assertUnitAccess, decideRequest, type CurrentUser } from "./access";

const lcdUser: CurrentUser = { accountId: "1", displayName: "LCĐ khoa Điện", role: "lcd", unitId: "lcd-dien" };
const schoolUnionUser: CurrentUser = { accountId: "2", displayName: "Hội đồng thi đua", role: "doan-truong", unitId: null };

describe("assertUnitAccess", () => {
  it("LCĐ đọc được hồ sơ của mình", () => {
    expect(() => assertUnitAccess(lcdUser, "lcd-dien")).not.toThrow();
  });

  it("LCĐ không đọc được hồ sơ của LCĐ khác", () => {
    expect(() => assertUnitAccess(lcdUser, "lcd-cntt")).toThrow(AccessError);
  });

  it("Đoàn trường đọc được hồ sơ của mọi LCĐ", () => {
    expect(() => assertUnitAccess(schoolUnionUser, "lcd-cntt")).not.toThrow();
  });
});

describe("decideRequest", () => {
  it.each(["/", "/lcd", "/doan-truong/tham-dinh", "/trang-moi", "/dang-nhap/khac", "/apikhac", "/logoskhac"])(
    "chưa đăng nhập mở %s thì về trang đăng nhập",
    (pathname) => {
      expect(decideRequest(pathname, undefined)).toEqual({ type: "redirect", to: "/dang-nhap" });
    },
  );

  it.each(["/api", "/api/ho-so"])("chưa đăng nhập gọi %s thì bị từ chối", (pathname) => {
    expect(decideRequest(pathname, undefined)).toEqual({ type: "unauthorized" });
  });

  it("ai cũng mở được trang đăng nhập", () => {
    expect(decideRequest("/dang-nhap", undefined)).toEqual({ type: "allow" });
    expect(decideRequest("/dang-nhap", "lcd")).toEqual({ type: "allow" });
  });

  it("chưa đăng nhập vẫn xem được ảnh logo", () => {
    expect(decideRequest("/logos/doan-tncs.png", undefined)).toEqual({ type: "allow" });
  });

  it.each([
    "/robots.txt",
    "/icon",
    "/icon.svg",
    "/icon.png",
    "/apple-icon",
    "/apple-icon.png",
    "/opengraph-image",
    "/opengraph-image.png",
    "/api/health",
  ])("chưa đăng nhập vẫn mở được %s", (pathname) => {
    expect(decideRequest(pathname, undefined)).toEqual({ type: "allow" });
  });

  it.each(["/robots.txt/khac", "/icon-khac.svg", "/icon/khac", "/opengraph-image-khac.png", "/apple-icon.png.map"])(
    "chưa đăng nhập mở %s gần giống đường dẫn công khai thì vẫn về trang đăng nhập",
    (pathname) => {
      expect(decideRequest(pathname, undefined)).toEqual({ type: "redirect", to: "/dang-nhap" });
    },
  );

  it.each(["/api/health/khac", "/api/healthz"])("chưa đăng nhập gọi %s thì vẫn bị từ chối", (pathname) => {
    expect(decideRequest(pathname, undefined)).toEqual({ type: "unauthorized" });
  });

  it("đã đăng nhập vẫn mở được đường dẫn công khai", () => {
    expect(decideRequest("/robots.txt", "lcd")).toEqual({ type: "allow" });
    expect(decideRequest("/api/health", "doan-truong")).toEqual({ type: "allow" });
  });

  it("mỗi vai trò chỉ vào khu vực của mình", () => {
    expect(decideRequest("/lcd/tu-cham", "lcd")).toEqual({ type: "allow" });
    expect(decideRequest("/doan-truong", "lcd")).toEqual({ type: "redirect", to: "/lcd" });
    expect(decideRequest("/lcd/tu-cham", "doan-truong")).toEqual({ type: "redirect", to: "/doan-truong" });
  });
});
