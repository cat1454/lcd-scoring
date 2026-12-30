import { isIPv6 } from "node:net";

import { CredentialsSignin } from "next-auth";

import { authenticate, type SessionAccount } from "./accounts";
import { LoginLimiter } from "./login-limiter";

/** Dài hơn mọi tên đăng nhập thật; chặn trước để không giữ chuỗi quá dài trong bộ nhớ. */
const MAX_USERNAME_LENGTH = 200;
const IPV6_GROUPS = 8;
const NETWORK_GROUPS = 4;
/** Địa chỉ IPv4 viết dưới dạng IPv6; mỗi địa chỉ là một máy riêng, không gộp theo dải. */
const IPV4_MAPPED_PREFIX = "::ffff:";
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

  const { waitMs, release } = loginLimiter.start(clientNetwork(headers), username);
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

/** Nginx và Cloudflare ghi địa chỉ thật vào cuối X-Forwarded-For; phần đứng trước do người gửi tự điền được. */
function clientNetwork(headers: Headers): string {
  const ip = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
  return isIPv6(ip) ? ipv6Network(ip) : ip;
}

/** Nhà mạng cấp cho mỗi nơi cả dải IPv6 cùng 4 nhóm đầu, đổi địa chỉ trong dải rất dễ, nên tính cả dải là một. */
function ipv6Network(ip: string): string {
  // URL đưa mọi cách viết của một địa chỉ về cùng một dạng, nhưng không nhận phần %zone.
  const address = new URL(`http://[${ip.split("%")[0]}]`).hostname.slice(1, -1);
  if (address.startsWith(IPV4_MAPPED_PREFIX)) return address;

  const [head, tail = []] = address.split("::").map((part) => part.split(":").filter(Boolean));
  const zeros = Array<string>(IPV6_GROUPS - head.length - tail.length).fill("0");
  return [...head, ...zeros, ...tail].slice(0, NETWORK_GROUPS).join(":");
}
