import { CredentialsSignin } from "next-auth";

import { authenticate, type SessionAccount } from "./accounts";
import { LoginLimiter } from "./login-limiter";

/** Dài hơn mọi tên đăng nhập thật; chặn trước để không giữ chuỗi quá dài trong bộ nhớ. */
const MAX_USERNAME_LENGTH = 200;
const loginLimiter = new LoginLimiter();

export class TooManyFailuresError extends CredentialsSignin {
  constructor(readonly waitMs: number) {
    super();
  }
}

interface LoginInput {
  username: string;
  password: string;
  headers: Headers;
}

/**
 * So mật khẩu, có chặn khi sai nhiều lần. Phải đếm ngay tại đây chứ không đếm trong server action:
 * gửi kèm header X-Auth-Return-Redirect thì signIn của Auth.js không ném lỗi dù sai mật khẩu.
 */
export async function limitedAuthenticate(
  database: Parameters<typeof authenticate>[0],
  { username, password, headers }: LoginInput,
): Promise<SessionAccount | null> {
  // PostgreSQL báo lỗi khi gặp ký tự \0, mà lỗi hệ thống thì không bị tính là một lần sai.
  if (username.length > MAX_USERNAME_LENGTH || username.includes("\0")) return null;

  const { waitMs, release } = loginLimiter.start(clientIp(headers), username);
  if (waitMs > 0) throw new TooManyFailuresError(waitMs);
  try {
    const account = await authenticate(database, username, password);
    if (account) release();
    return account;
  } catch (error) {
    release();
    throw error;
  }
}

/** Nginx ghi địa chỉ thật vào cuối X-Forwarded-For; phần đứng trước do người gửi tự điền được. */
function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
}
