import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Phiên chưa đọc xong: LoginPanel luôn chờ, nên bản dựng sẵn chỉ có phần thay thế của Suspense.
vi.mock("./session", () => ({ getCurrentUser: () => new Promise(() => {}) }));
vi.mock("./actions", () => ({ signOutAction: async () => {}, signInAction: async () => ({}) }));

const { LoginScreen } = await import("./login-screen");

describe("trang đăng nhập dựng sẵn", () => {
  it("có sẵn form đăng nhập trong lúc chờ đọc phiên, để thẻ không đổi chiều cao khi form hiện ra", () => {
    const html = renderToStaticMarkup(LoginScreen());
    expect(html).toContain("Đăng nhập</h1>");
    expect(html).toContain('name="username"');
    expect(html).toContain('name="password"');
  });
});
