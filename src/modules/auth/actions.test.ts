import { AuthError, CredentialsSignin } from "@auth/core/errors";
import { describe, expect, it, vi } from "vitest";

const signIn = vi.fn();

// Vitest không nạp được next-auth (thiếu next/server); ở đây chỉ cần các lớp lỗi, next-auth cũng lấy từ thư viện này.
vi.mock("next-auth", () => import("@auth/core/errors"));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("./accounts", () => ({}));
vi.mock("./auth", () => ({ signIn, signOut: vi.fn() }));

const { signInAction } = await import("./actions");
const { TooManyFailuresError } = await import("./limited-authenticate");

const tooMany = (minutes: number) => `Đăng nhập sai quá nhiều lần. Thử lại sau ${minutes} phút.`;

describe("thông báo lỗi khi đăng nhập", () => {
  it.each([
    ["còn 1 mili giây", new TooManyFailuresError(1), tooMany(1)],
    ["còn đúng 1 phút", new TooManyFailuresError(60_000), tooMany(1)],
    ["còn hơn 1 phút", new TooManyFailuresError(60_001), tooMany(2)],
    ["sai mật khẩu", new CredentialsSignin(), "Tên đăng nhập hoặc mật khẩu không đúng."],
    ["lỗi hệ thống", new AuthError("mất CSDL"), "Hệ thống đang gặp lỗi, chưa đăng nhập được. Thử lại sau ít phút."],
  ])("%s", async (_case, error, message) => {
    signIn.mockRejectedValue(error);
    const formData = new FormData();
    formData.set("username", " lcd.dien ");
    formData.set("password", "mat-khau");
    expect(await signInAction({ username: "" }, formData)).toEqual({ username: "lcd.dien", error: message });
  });
});
