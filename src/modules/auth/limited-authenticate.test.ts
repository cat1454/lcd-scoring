import { describe, expect, it, vi } from "vitest";

import type { SessionAccount } from "./accounts";
import { MAX_FAILURES_PER_ACCOUNT, WINDOW_MS } from "./login-limiter";

const authenticate = vi.fn<() => Promise<SessionAccount | null>>();

// Vitest không nạp được next-auth (thiếu next/server); ở đây chỉ cần lớp lỗi, next-auth cũng lấy từ thư viện này.
vi.mock("next-auth", () => import("@auth/core/errors"));
vi.mock("./accounts", () => ({ authenticate }));

const { limitedAuthenticate, TooManyFailuresError } = await import("./limited-authenticate");

const ACCOUNT: SessionAccount = { accountId: "tk-1", role: "lcd", passwordVersion: "v1" };
const TOO_MANY = expect.any(TooManyFailuresError);

/** Bộ đếm dùng chung cả file, nên mỗi test dùng một địa chỉ riêng. */
function submit(forwardedFor: string, username = "lcd.dien") {
  const headers = new Headers({ "x-forwarded-for": forwardedFor });
  return limitedAuthenticate({} as never, { username, password: "mat-khau", headers });
}

async function fail(times: number, ip: string) {
  authenticate.mockReset().mockResolvedValue(null);
  for (let index = 0; index < times; index += 1) expect(await submit(ip)).toBeNull();
}

describe("limitedAuthenticate", () => {
  it("sai đủ số lần thì chặn, không so mật khẩu nữa dù mật khẩu đúng", async () => {
    await fail(MAX_FAILURES_PER_ACCOUNT, "203.0.113.1");
    authenticate.mockReset().mockResolvedValue(ACCOUNT);
    const error = await submit("203.0.113.1").catch((reason: unknown) => reason);
    expect(error).toEqual(TOO_MANY);
    expect((error as InstanceType<typeof TooManyFailuresError>).waitMs).toBeGreaterThan(WINDOW_MS - 60_000);
    expect(authenticate).not.toHaveBeenCalled();
  });

  it("gửi nhiều yêu cầu cùng lúc cũng chỉ được thử đúng số lần", async () => {
    authenticate.mockReset().mockResolvedValue(null);
    await Promise.allSettled(Array.from({ length: 20 }, () => submit("203.0.113.2")));
    expect(authenticate).toHaveBeenCalledTimes(MAX_FAILURES_PER_ACCOUNT);
  });

  it("lấy địa chỉ do Nginx ghi ở cuối, không tin phần người gửi tự điền", async () => {
    authenticate.mockReset().mockResolvedValue(null);
    for (let index = 0; index < MAX_FAILURES_PER_ACCOUNT; index += 1) await submit(`10.0.0.${index}, 203.0.113.3`);
    await expect(submit("10.0.0.99, 203.0.113.3")).rejects.toEqual(TOO_MANY);
  });

  it("đăng nhập đúng không bị tính là lần sai, và không xóa các lần sai trước", async () => {
    await fail(MAX_FAILURES_PER_ACCOUNT - 1, "203.0.113.4");
    authenticate.mockResolvedValue(ACCOUNT);
    for (let index = 0; index < MAX_FAILURES_PER_ACCOUNT; index += 1) {
      expect(await submit("203.0.113.4")).toBe(ACCOUNT);
    }
    await fail(1, "203.0.113.4");
    await expect(submit("203.0.113.4")).rejects.toEqual(TOO_MANY);
  });

  it("lỗi hệ thống được ném lại và không bị tính là lần sai", async () => {
    authenticate.mockReset().mockRejectedValue(new Error("mất kết nối CSDL"));
    for (let index = 0; index < MAX_FAILURES_PER_ACCOUNT * 2; index += 1) {
      await expect(submit("203.0.113.5")).rejects.toThrow("mất kết nối CSDL");
    }
  });

  it("thiếu địa chỉ thì vẫn chặn", async () => {
    await fail(MAX_FAILURES_PER_ACCOUNT, "");
    await expect(submit("")).rejects.toEqual(TOO_MANY);
  });
});

describe("địa chỉ IPv6", () => {
  it.each([
    ["đổi phần đuôi", (index: number) => `2001:db8:1:2:${index}::9`],
    ["viết tắt phần giữa", (index: number) => `2001:db8::${index}`],
  ])("tính cả dải là một mạng khi %s", async (_case, address) => {
    authenticate.mockReset().mockResolvedValue(null);
    for (let index = 1; index <= MAX_FAILURES_PER_ACCOUNT; index += 1) expect(await submit(address(index))).toBeNull();
    await expect(submit(address(99))).rejects.toEqual(TOO_MANY);
  });

  it.each([
    ["chữ hoa, số 0 đầu và dạng đầy đủ", ["2001:db8:a:2::1", "2001:0DB8:000A:0002::2", "2001:db8:a:2:0:0:0:3", "2001:DB8:A:2::4", "2001:db8:a:2::5"], "2001:0db8:000a:0002:0000:0000:0000:0006"],
    ["phần đuôi viết kiểu IPv4", ["2001:db8:b:2::192.0.2.1", "2001:db8:b:2::192.0.2.2", "2001:db8:b:2::3", "2001:db8:b:2::4", "2001:db8:b:2::5"], "2001:db8:b:2::192.0.2.9"],
    ["phần zone", ["fe80::1%eth0.1", "fe80:0:0:0:0:0:0:1%eth0:1", "fe80::3", "fe80::4%1", "fe80::5"], "fe80::6"],
    ["hai kiểu viết của một địa chỉ IPv4", ["::ffff:192.0.2.1", "::ffff:c000:201", "::FFFF:192.0.2.1", "::ffff:c000:0201", "::ffff:192.0.2.1"], "::ffff:c000:201"],
  ])("nhận ra cùng một mạng dù khác %s", async (_case, addresses, last) => {
    authenticate.mockReset().mockResolvedValue(null);
    for (const address of addresses) expect(await submit(address)).toBeNull();
    await expect(submit(last)).rejects.toEqual(TOO_MANY);
  });

  it("hai địa chỉ IPv4 viết dưới dạng IPv6 thì tính riêng", async () => {
    await fail(MAX_FAILURES_PER_ACCOUNT, "::ffff:198.51.100.1");
    expect(await submit("::ffff:198.51.100.2")).toBeNull();
  });

  it("dải khác thì tính riêng", async () => {
    await fail(MAX_FAILURES_PER_ACCOUNT, "2001:db8:5:1::1");
    expect(await submit("2001:db8:5:2::1")).toBeNull();
  });
});

describe("kiểm tra tên đăng nhập trước khi so mật khẩu", () => {
  it("nhận tên đăng nhập dài đúng 200 ký tự", async () => {
    authenticate.mockReset().mockResolvedValue(ACCOUNT);
    expect(await submit("203.0.113.7", "a".repeat(200))).toBe(ACCOUNT);
  });

  it.each([["quá dài", "a".repeat(201)], ["có ký tự \\0", "lcd\0"]])(
    "tên đăng nhập %s bị từ chối ngay, không đụng CSDL",
    async (_case, username) => {
      authenticate.mockReset();
      expect(await submit("203.0.113.6", username)).toBeNull();
      expect(authenticate).not.toHaveBeenCalled();
    },
  );
});
