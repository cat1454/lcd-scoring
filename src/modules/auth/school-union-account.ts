import type { db } from "@/prisma/db";

// Ghi đuôi .ts vì file này còn được Node chạy trực tiếp, xem scripts/create-school-union-account.ts.
import { generatePassword, hashPassword } from "./password.ts";

/** Tạo tài khoản Đoàn trường duy nhất và trả về mật khẩu ngẫu nhiên; CSDL chỉ giữ bản băm. */
export async function createSchoolUnionAccount(
  database: Pick<typeof db, "orm">,
  username: string,
): Promise<string> {
  const { Account } = database.orm.public;
  if (await Account.where({ role: "doan-truong" }).first()) throw new Error("Đã có tài khoản Đoàn trường.");

  const password = generatePassword();
  await Account.create({ username, passwordHash: await hashPassword(password), role: "doan-truong" });
  return password;
}
