import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createTestDatabase, type Database } from "@/prisma/test-database";

import { authenticate, findCurrentUser } from "./accounts";
import { hashPassword } from "./password";
import { createSchoolUnionAccount } from "./school-union-account";

/** Chỉ chạy khi có TEST_DATABASE_URL (xem README). */
const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;
const PASSWORD = "mat-khau-thu";

let db: Database;
let dropDatabase: (() => Promise<void>) | undefined;

beforeAll(async () => {
  if (!adminUrl) return;
  ({ db, drop: dropDatabase } = await createTestDatabase(adminUrl));
  await db.orm.public.Unit.create({ id: "lcd-dien", name: "LCĐ khoa Điện" });
  await db.orm.public.Account.create({
    username: "lcd-dien", passwordHash: await hashPassword(PASSWORD), role: "lcd", unitId: "lcd-dien",
  });
}, SETUP_TIMEOUT_MS);

afterAll(() => dropDatabase?.(), SETUP_TIMEOUT_MS);

describe.skipIf(!adminUrl)("authenticate", () => {
  it("đúng tên và mật khẩu thì cho vào và ghi lần đăng nhập cuối", async () => {
    expect(await authenticate(db, "lcd-dien", PASSWORD)).toMatchObject({ role: "lcd" });
    const account = await db.orm.public.Account.where({ username: "lcd-dien" }).first();
    expect(account?.lastLoginAt).not.toBeNull();
  });

  it("sai mật khẩu và sai tên đăng nhập trả về giống hệt nhau", async () => {
    expect(await authenticate(db, "lcd-dien", "sai")).toBeNull();
    expect(await authenticate(db, "khong-co", PASSWORD)).toBeNull();
  });
});

describe.skipIf(!adminUrl)("findCurrentUser", () => {
  it("phiên của LCĐ gắn với đúng đơn vị", async () => {
    const session = await authenticate(db, "lcd-dien", PASSWORD);
    expect(await findCurrentUser(db, session!)).toEqual({
      accountId: session!.accountId, displayName: "LCĐ khoa Điện", role: "lcd", unitId: "lcd-dien",
    });
  });

  it("đổi mật khẩu thì phiên cũ hết hiệu lực", async () => {
    const session = await authenticate(db, "lcd-dien", PASSWORD);
    await db.orm.public.Account.where({ username: "lcd-dien" }).updateFirst({ passwordHash: await hashPassword("moi") });
    expect(await findCurrentUser(db, session!)).toBeNull();
  });

  it("tài khoản bị xóa thì phiên hết hiệu lực", async () => {
    await db.orm.public.Unit.create({ id: "lcd-hoa", name: "LCĐ khoa Hóa" });
    await db.orm.public.Account.create({
      username: "lcd-hoa", passwordHash: await hashPassword(PASSWORD), role: "lcd", unitId: "lcd-hoa",
    });
    const session = await authenticate(db, "lcd-hoa", PASSWORD);
    await db.orm.public.Account.where({ username: "lcd-hoa" }).deleteFirst();
    expect(await findCurrentUser(db, session!)).toBeNull();
  });
});

describe.skipIf(!adminUrl)("createSchoolUnionAccount", () => {
  it("tạo đúng một tài khoản, đăng nhập được bằng mật khẩu trả về", async () => {
    const password = await createSchoolUnionAccount(db, "doantruong");
    const session = await authenticate(db, "doantruong", password);
    expect(await findCurrentUser(db, session!)).toMatchObject({ role: "doan-truong", unitId: null });
    await expect(createSchoolUnionAccount(db, "doantruong2")).rejects.toThrow("Đã có tài khoản Đoàn trường.");
  });
});
