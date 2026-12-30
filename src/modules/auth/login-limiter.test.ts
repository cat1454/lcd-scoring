import { beforeEach, describe, expect, it } from "vitest";

import { LoginLimiter, MAX_FAILURES_PER_ACCOUNT, MAX_FAILURES_PER_IP, WINDOW_MS } from "./login-limiter";

const IP = "203.0.113.5";
const OTHER_IP = "203.0.113.6";

let now: number;
let limiter: LoginLimiter;

beforeEach(() => {
  now = 1_000_000;
  limiter = new LoginLimiter(() => now);
});

function fail(times: number, username = "lcd.dien", ip = IP) {
  for (let index = 0; index < times; index += 1) limiter.start(ip, username);
}

describe("chặn khi đăng nhập sai nhiều lần", () => {
  it("cho thử đủ số lần, lần kế tiếp bị chặn và báo thời gian còn lại", () => {
    fail(MAX_FAILURES_PER_ACCOUNT - 1);
    expect(limiter.start(IP, "lcd.dien").waitMs).toBe(0);
    now += 60_000;
    expect(limiter.start(IP, "lcd.dien").waitMs).toBe(WINDOW_MS - 60_000);
  });

  it("mở lại đúng lúc hết thời gian, thử trong lúc bị chặn không kéo dài thêm", () => {
    fail(MAX_FAILURES_PER_ACCOUNT);
    now += WINDOW_MS - 1;
    expect(limiter.start(IP, "lcd.dien").waitMs).toBe(1);
    now += 1;
    expect(limiter.start(IP, "lcd.dien").waitMs).toBe(0);
  });

  it("chờ tới khi lần sai cũ nhất hết hạn, không phải lần mới nhất", () => {
    fail(1);
    now += 60_000;
    fail(MAX_FAILURES_PER_ACCOUNT - 1);
    expect(limiter.start(IP, "lcd.dien").waitMs).toBe(WINDOW_MS - 60_000);
  });

  it("không chặn tài khoản khác cùng mạng, không chặn cùng tài khoản ở mạng khác", () => {
    fail(MAX_FAILURES_PER_ACCOUNT);
    expect(limiter.start(IP, "lcd.xay-dung").waitMs).toBe(0);
    expect(limiter.start(OTHER_IP, "lcd.dien").waitMs).toBe(0);
  });

  it("chặn cả địa chỉ khi thử lần lượt nhiều tên đăng nhập", () => {
    for (let index = 0; index < MAX_FAILURES_PER_IP; index += 1) {
      expect(limiter.start(IP, `ten-${index}`).waitMs).toBe(0);
    }
    expect(limiter.start(IP, "ten-moi").waitMs).toBe(WINDOW_MS);
    expect(limiter.start(OTHER_IP, "ten-moi").waitMs).toBe(0);
  });

  it("bỏ các lượt đã hết hạn để bộ nhớ không tăng mãi", () => {
    fail(MAX_FAILURES_PER_ACCOUNT);
    now += WINDOW_MS;
    fail(1);
    expect(limiter.size).toBe(1);
  });
});

describe("trả lại lượt không phải lần sai", () => {
  it("không tính vào tài khoản lẫn địa chỉ", () => {
    for (let index = 0; index < MAX_FAILURES_PER_IP * 2; index += 1) {
      const slot = limiter.start(IP, "lcd.dien");
      expect(slot.waitMs).toBe(0);
      slot.release();
    }
  });

  it("chỉ trả đúng lượt đó, các lượt gửi cùng lúc vẫn bị tính", () => {
    const correct = limiter.start(IP, "lcd.dien");
    fail(MAX_FAILURES_PER_ACCOUNT - 1);
    correct.release();
    fail(1);
    expect(limiter.start(IP, "lcd.dien").waitMs).toBe(WINDOW_MS);
  });

  it("trả lượt đã hết hạn không làm giảm các lần sai mới", () => {
    const slow = limiter.start(IP, "lcd.dien");
    now += WINDOW_MS;
    fail(MAX_FAILURES_PER_ACCOUNT);
    slow.release();
    expect(limiter.start(IP, "lcd.dien").waitMs).toBe(WINDOW_MS);
  });
});
