import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";

import { generatePassword, hashPassword, UNKNOWN_ACCOUNT_HASH, verifyPassword } from "./password";

const MAX_BYTES = 72;

describe("mật khẩu", () => {
  it("băm rồi so lại đúng, không lưu mật khẩu gốc", async () => {
    const hash = await hashPassword("mật khẩu đúng");
    expect(hash).not.toContain("mật khẩu đúng");
    expect(await verifyPassword("mật khẩu đúng", hash)).toBe(true);
    expect(await verifyPassword("mật khẩu sai", hash)).toBe(false);
  });

  it("nhận đúng 72 byte, từ chối 73 byte thay vì lặng lẽ cắt bớt", async () => {
    const longest = "a".repeat(MAX_BYTES);
    const hash = await hashPassword(longest);
    expect(await verifyPassword(longest, hash)).toBe(true);
    expect(await verifyPassword(`${longest}b`, hash)).toBe(false);
    await expect(hashPassword(`${longest}b`)).rejects.toThrow(/72 byte/);
  });

  it("hash dùng khi tên đăng nhập sai có cùng độ khó với hash thật", async () => {
    expect(bcrypt.getRounds(UNKNOWN_ACCOUNT_HASH)).toBe(bcrypt.getRounds(await hashPassword("x")));
  });

  it("mật khẩu sinh ra dài 16 ký tự và không lặp lại", () => {
    const passwords = Array.from({ length: 100 }, generatePassword);
    expect(new Set(passwords).size).toBe(passwords.length);
    expect(passwords[0]).toMatch(/^[\w-]{16}$/);
  });
});
