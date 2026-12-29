// Chạy một lần sau khi tạo bảng: npm run account:doan-truong -- <tên đăng nhập>
import { db } from "../../../prisma/db.ts";
import { createSchoolUnionAccount } from "../school-union-account.ts";

const username = process.argv[2]?.trim();
if (!username) throw new Error("Thiếu tên đăng nhập. Cách dùng: npm run account:doan-truong -- <tên đăng nhập>");

try {
  const password = await createSchoolUnionAccount(db, username);
  process.stdout.write(`Đã tạo tài khoản Đoàn trường.\nTên đăng nhập: ${username}\nMật khẩu (chỉ hiện một lần): ${password}\n`);
} finally {
  await db.close();
}
