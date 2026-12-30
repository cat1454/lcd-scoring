import { db } from "@/prisma/db";

import { requirePageUser } from "../session";
import { AccountManager } from "./account-manager";
import { listLcdAccounts } from "./lcd-accounts";

/** Màn Tài khoản Liên chi đoàn của Đoàn trường (wireframe 03). */
export async function LcdAccountsScreen() {
  await requirePageUser("doan-truong");
  return <AccountManager {...await listLcdAccounts(db)} />;
}
