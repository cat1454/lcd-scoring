import { createHash } from "node:crypto";

import type { Role } from "@/config/navigation";
import type { db } from "@/prisma/db";

import type { CurrentUser } from "./access";
import { UNKNOWN_ACCOUNT_HASH, verifyPassword } from "./password";

type Database = Pick<typeof db, "orm">;

const SCHOOL_UNION_DISPLAY_NAME = "Hội đồng thi đua";

/** Phần được lưu trong phiên đăng nhập. */
export interface SessionAccount {
  accountId: string;
  role: Role;
  /** Đổi khi mật khẩu đổi, để phiên mở bằng mật khẩu cũ hết hiệu lực. */
  passwordVersion: string;
}

/** Trả về null khi sai tên đăng nhập hoặc sai mật khẩu, không cho biết sai cái nào. */
export async function authenticate(
  database: Database,
  username: string,
  password: string,
): Promise<SessionAccount | null> {
  const { Account } = database.orm.public;
  const account = await Account.where({ username }).first();
  const isCorrect = await verifyPassword(password, account?.passwordHash ?? UNKNOWN_ACCOUNT_HASH);
  if (!account || !isCorrect) return null;

  await Account.where({ id: account.id }).updateFirst({ lastLoginAt: new Date() });
  return { accountId: account.id, role: account.role, passwordVersion: passwordVersionOf(account.passwordHash) };
}

/** Đọc lại tài khoản của phiên; null khi tài khoản đã bị xóa hoặc đã đổi mật khẩu. */
export async function findCurrentUser(
  database: Database,
  session: Pick<SessionAccount, "accountId" | "passwordVersion">,
): Promise<CurrentUser | null> {
  const account = await database.orm.public.Account.where({ id: session.accountId }).include("unit").first();
  if (!account || passwordVersionOf(account.passwordHash) !== session.passwordVersion) return null;

  if (account.role === "doan-truong") {
    return { accountId: account.id, displayName: SCHOOL_UNION_DISPLAY_NAME, role: account.role, unitId: null };
  }
  // CSDL bắt buộc tài khoản LCĐ gắn với một đơn vị (ràng buộc account_role_unit).
  if (!account.unit) throw new Error(`Tài khoản LCĐ ${account.id} không gắn với đơn vị nào.`);
  return { accountId: account.id, displayName: account.unit.name, role: account.role, unitId: account.unit.id };
}

function passwordVersionOf(passwordHash: string): string {
  return createHash("sha256").update(passwordHash).digest("hex");
}
