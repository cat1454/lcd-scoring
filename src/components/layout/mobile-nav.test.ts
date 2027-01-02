import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/lcd/ke-khai" }));

const { MobileNav, mobileBarTitle, lockPage } = await import("./mobile-nav");
const { StepLine } = await import("./step-bar");

describe("thanh đầu trang trên điện thoại", () => {
  it("ghi tên mục menu đang mở, kể cả ở trang con", () => {
    expect(mobileBarTitle("doan-truong", "/doan-truong/tai-khoan")).toBe("Tài khoản Liên chi đoàn");
    expect(mobileBarTitle("lcd", "/lcd/ke-khai")).toBe("Bộ tiêu chí");
  });

  it("đường dẫn không thuộc mục nào thì ghi tên hệ thống", () => {
    expect(mobileBarTitle("lcd", "/lcd-khac")).toBe("Chấm điểm thi đua");
  });

  it("nút mở menu trỏ tới ngăn kéo và báo đang đóng; ngăn kéo ẩn trên điện thoại khi đóng", () => {
    const props = { role: "lcd", logo: null, stepLine: null, children: "menu" } as const;
    const html = renderToStaticMarkup(createElement(MobileNav, props));
    expect(html).toContain('aria-label="Mở menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="menu-chinh"');
    expect(html).toMatch(/<aside id="menu-chinh"[^>]*max-md:invisible/);
    expect(html).toContain("Bộ tiêu chí");
  });
});

describe("dòng bước thu gọn", () => {
  it("ghi bước, tên bước và lượt của ai", () => {
    const text = renderToStaticMarkup(StepLine({ currentStep: 1, viewerRole: "lcd" })).replace(/<[^>]+>/g, " ");
    expect(text).toMatch(/Bước 1\/5\s+Chốt thang điểm\s+Việc của Đoàn trường/);
  });

  it("xong cả 5 bước thì báo đã xong", () => {
    expect(renderToStaticMarkup(StepLine({ currentStep: 6, viewerRole: "lcd" }))).toContain("Đã xong cả 5 bước");
  });
});

it("mở menu khóa nền, khi đóng hoặc đổi sang máy tính thì trả lại trạng thái cũ", () => {
  const item = { inert: false };
  const body = { style: { overflow: "auto" } };
  const page = { body, querySelectorAll: () => [item] } as unknown as Document;
  const restore = lockPage(page);
  expect(item.inert).toBe(true);
  expect(body.style.overflow).toBe("hidden");
  restore();
  expect(item.inert).toBe(false);
  expect(body.style.overflow).toBe("auto");
});
