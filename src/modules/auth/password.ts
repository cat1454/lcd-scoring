import { randomBytes } from "node:crypto";

import bcrypt from "bcryptjs";

const HASH_ROUNDS = 12;
/** bcrypt chỉ dùng 72 byte đầu; phần sau bị bỏ qua mà không báo gì. */
const MAX_PASSWORD_BYTES = 72;
const GENERATED_PASSWORD_BYTES = 12;

/** Hash của một chuỗi ngẫu nhiên không ai biết, để tên đăng nhập sai cũng tốn thời gian so mật khẩu như thật. */
export const UNKNOWN_ACCOUNT_HASH = "$2b$12$dDkcRiThUWPK/fg0yxSY7O0JUjncdwqXCmJCDwf6tCXpIDlWm5HW.";

export async function hashPassword(password: string): Promise<string> {
  if (isTooLong(password)) throw new Error(`Mật khẩu dài quá ${MAX_PASSWORD_BYTES} byte.`);
  return bcrypt.hash(password, HASH_ROUNDS);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return !isTooLong(password) && bcrypt.compare(password, passwordHash);
}

export function generatePassword(): string {
  return randomBytes(GENERATED_PASSWORD_BYTES).toString("base64url");
}

function isTooLong(password: string): boolean {
  return Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES;
}
