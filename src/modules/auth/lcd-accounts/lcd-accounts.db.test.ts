import "dotenv/config";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { listChanges } from "@/modules/audit";
import { createTestDatabase, type Database } from "@/prisma/test-database";

import { authenticate, findCurrentUser } from "../accounts";
import { createSchoolUnionAccount } from "../school-union-account";
import { createLcdAccount, listLcdAccounts, resetLcdPassword, updateDriveFolder, type CreateInput } from "./lcd-accounts";

/** Chỉ chạy khi có TEST_DATABASE_URL (xem README). */
const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;
const FOLDER = "https://drive.google.com/drive/folders/dien";
const NEW_FOLDER = "https://drive.google.com/drive/folders/dien-moi";

let db: Database;
let dropDatabase: (() => Promise<void>) | undefined;
let actorId: string;

beforeAll(async () => {
  if (!adminUrl) return;
  ({ db, drop: dropDatabase } = await createTestDatabase(adminUrl));
  await createSchoolUnionAccount(db, "doantruong");
  actorId = (await db.orm.public.Account.where({ role: "doan-truong" }).first())!.id;
}, SETUP_TIMEOUT_MS);

afterAll(() => dropDatabase?.(), SETUP_TIMEOUT_MS);

beforeEach(async () => {
  if (!adminUrl) return;
  await db.orm.public.Account.where({ role: "lcd" }).deleteAndCount();
  await db.orm.public.Unit.where((unit) => unit.id.isNotNull()).deleteAndCount();
});

const create = (change: Partial<CreateInput> = {}) =>
  createLcdAccount(db, { unitId: "lcd-dien", username: "lcd.khoa-dien", driveFolderUrl: FOLDER, actorId, ...change });

const findAccount = async () => (await listLcdAccounts(db)).accounts[0];

describe.skipIf(!adminUrl)("cấp tài khoản", () => {
  it("lưu tài khoản và link thư mục, đăng nhập được bằng mật khẩu trả về", async () => {
    const { password, ...credentials } = await create({ username: " lcd.khoa-dien ", driveFolderUrl: ` ${FOLDER} ` });
    expect(credentials).toEqual({ unitName: "Liên chi đoàn khoa Điện", username: "lcd.khoa-dien" });

    const { accounts, unitsWithoutAccount } = await listLcdAccounts(db);
    expect(accounts).toEqual([{
      id: expect.any(String), unitId: "lcd-dien", unitName: "Liên chi đoàn khoa Điện", username: "lcd.khoa-dien",
      driveFolderUrl: FOLDER, lastLoginAt: null,
    }]);
    expect(unitsWithoutAccount).toHaveLength(8);
    expect(unitsWithoutAccount.map(({ id }) => id)).not.toContain("lcd-dien");

    const session = await authenticate(db, "lcd.khoa-dien", password);
    expect(await findCurrentUser(db, session!)).toMatchObject({ role: "lcd", unitId: "lcd-dien" });
  });

  it("ghi nhật ký tài khoản và link thư mục, không có mật khẩu", async () => {
    const { password } = await create();
    const { id } = await findAccount();
    // Nhật ký không xóa được nên đơn vị còn cả thay đổi của test trước; chỉ xem thay đổi mới nhất.
    const [accountChange] = await listChanges(db, { entityType: "Account", entityId: id });
    const [unitChange] = await listChanges(db, { entityType: "Unit", entityId: "lcd-dien" });
    const changes = [accountChange, unitChange];
    expect(changes).toMatchObject([
      { action: "account.create", oldValue: null, newValue: { username: "lcd.khoa-dien", unitId: "lcd-dien" }, actor: { id: actorId } },
      { action: "unit.drive-folder", oldValue: { driveFolderUrl: null }, newValue: { driveFolderUrl: FOLDER } },
    ]);
    expect(JSON.stringify(changes)).not.toContain(password);
  });

  it("LCĐ đã có tài khoản thì không cấp thêm", async () => {
    await create();
    await expect(create({ username: "lcd.khac" })).rejects.toThrow("Liên chi đoàn khoa Điện đã có tài khoản.");
  });

  it("hai lần cấp cùng lúc cho một LCĐ thì chỉ một lần được", async () => {
    const results = await Promise.allSettled([create(), create({ username: "lcd.khac" })]);
    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect((await listLcdAccounts(db)).accounts).toHaveLength(1);
  });

  it.each(["lcd.khoa-dien", "doantruong"])("tên đăng nhập %s đã có thì báo và không lưu gì", async (username) => {
    await create();
    await expect(create({ unitId: "lcd-cokhi", username })).rejects.toThrow("đã có người dùng");
    expect(await db.orm.public.Unit.where({ id: "lcd-cokhi" }).first()).toBeNull();
  });
});

describe("dữ liệu nhập sai khi cấp tài khoản", () => {
  it.each([
    ["không chọn LCĐ", { unitId: "" }, "Chọn Liên chi đoàn"],
    ["đơn vị không phải LCĐ", { unitId: "doan-truong" }, "Chọn Liên chi đoàn"],
    ["thiếu tên đăng nhập", { username: " " }, "Nhập tên đăng nhập"],
    ["tên có dấu", { username: "lcd.điện" }, "Tên đăng nhập chỉ gồm"],
    ["tên có chữ hoa", { username: "LCD.dien" }, "Tên đăng nhập chỉ gồm"],
    ["tên có dấu cách", { username: "lcd dien" }, "Tên đăng nhập chỉ gồm"],
    ["tên dài 51 ký tự", { username: "a".repeat(51) }, "Tên đăng nhập chỉ gồm"],
    ["thiếu link", { driveFolderUrl: "" }, "Link thư mục phải là link Google Drive"],
    ["link không phải Drive", { driveFolderUrl: "https://example.com/a" }, "Link thư mục phải là link Google Drive"],
    ["link không phải https", { driveFolderUrl: "javascript:alert(1)" }, "Link thư mục phải là link Google Drive"],
  ])("%s", async (_name, change, message) => {
    await expect(create(change)).rejects.toThrow(message);
  });
});

describe.skipIf(!adminUrl)("đặt lại mật khẩu", () => {
  it("mật khẩu cũ và phiên cũ hết hiệu lực, mật khẩu mới đăng nhập được", async () => {
    const { password: oldPassword } = await create();
    const session = await authenticate(db, "lcd.khoa-dien", oldPassword);
    const { id } = await findAccount();

    const { password } = await resetLcdPassword(db, { accountId: id, actorId, reason: "BCH đổi nhiệm kỳ" });
    expect(await findCurrentUser(db, session!)).toBeNull();
    expect(await authenticate(db, "lcd.khoa-dien", oldPassword)).toBeNull();
    expect(await authenticate(db, "lcd.khoa-dien", password)).not.toBeNull();
  });

  it("ghi nhật ký ai làm và lý do, không có mật khẩu hay bản băm", async () => {
    await create();
    const { id } = await findAccount();
    const { password } = await resetLcdPassword(db, { accountId: id, actorId, reason: " BCH đổi nhiệm kỳ " });
    const [change] = await listChanges(db, { entityType: "Account", entityId: id });
    expect(change).toMatchObject({ action: "account.reset-password", reason: "BCH đổi nhiệm kỳ", actor: { id: actorId } });
    expect([change.oldValue, change.newValue]).toEqual([{ username: "lcd.khoa-dien" }, { username: "lcd.khoa-dien" }]);
    expect(JSON.stringify(change)).not.toContain(password);
  });

  it("thiếu lý do thì không đổi", async () => {
    const { password } = await create();
    const { id } = await findAccount();
    await expect(resetLcdPassword(db, { accountId: id, actorId, reason: " " })).rejects.toThrow("Nhập lý do");
    expect(await authenticate(db, "lcd.khoa-dien", password)).not.toBeNull();
  });

  it("không đặt lại được mật khẩu của tài khoản Đoàn trường", async () => {
    await expect(resetLcdPassword(db, { accountId: actorId, actorId, reason: "thử" })).rejects.toThrow("Không tìm thấy tài khoản Liên chi đoàn");
  });
});

describe.skipIf(!adminUrl)("đổi link thư mục Drive", () => {
  const update = (change: { driveFolderUrl?: string; reason?: string; unitId?: string } = {}) =>
    updateDriveFolder(db, { unitId: "lcd-dien", driveFolderUrl: NEW_FOLDER, reason: "Đổi thư mục", actorId, ...change });

  it("lưu link mới và ghi giá trị cũ, mới", async () => {
    await create();
    await update();
    expect((await findAccount()).driveFolderUrl).toBe(NEW_FOLDER);
    const [change] = await listChanges(db, { entityType: "Unit", entityId: "lcd-dien" });
    expect(change).toMatchObject({
      action: "unit.drive-folder", reason: "Đổi thư mục",
      oldValue: { driveFolderUrl: FOLDER }, newValue: { driveFolderUrl: NEW_FOLDER },
    });
  });

  it.each([
    ["link không phải Drive", { driveFolderUrl: "https://example.com" }, "Link thư mục phải là link Google Drive"],
    ["link không đổi", { driveFolderUrl: FOLDER }, "Link mới giống link đang lưu"],
    ["thiếu lý do", { reason: "" }, "Nhập lý do đổi link"],
    ["LCĐ không có", { unitId: "khong-co" }, "Không tìm thấy Liên chi đoàn này"],
  ])("%s thì báo và giữ link cũ", async (_name, change, message) => {
    await create();
    await expect(update(change)).rejects.toThrow(message);
    expect((await findAccount()).driveFolderUrl).toBe(FOLDER);
  });
});
