import { units } from "@/config/units";
import { isGoogleDriveLink } from "@/lib/minh-chung";
import { recordChange } from "@/modules/audit";
import type { db as appDb } from "@/prisma/db";

import { generatePassword, hashPassword } from "../password";

type Database = typeof appDb;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

const LCD_UNITS = units.filter(({ kind }) => kind === "lcd").map(({ id, name }) => ({ id, name }));
/** Chữ thường không dấu và số, các phần nối bằng một dấu chấm hoặc gạch ngang: lcd.khoa-dien. */
const USERNAME = /^[a-z0-9]+([.-][a-z0-9]+)*$/;
const MAX_USERNAME_LENGTH = 50;
const CREATE_REASON = "Cấp tài khoản Liên chi đoàn";

/** Lỗi do dữ liệu nhập hoặc trạng thái hiện tại; thông báo hiện thẳng cho người dùng. */
export class LcdAccountError extends Error {}

export interface UnitOption {
  id: string;
  name: string;
}

export interface LcdAccount {
  id: string;
  unitId: string;
  unitName: string;
  username: string;
  driveFolderUrl: string | null;
  lastLoginAt: Date | null;
}

/** Mật khẩu chỉ có ở kết quả này; CSDL và nhật ký không lưu. */
export interface Credentials {
  unitName: string;
  username: string;
  password: string;
}

/** Tài khoản đã cấp, theo thứ tự tên LCĐ, và các LCĐ chưa có tài khoản. */
export async function listLcdAccounts(
  db: Pick<Database, "orm">,
): Promise<{ accounts: LcdAccount[]; unitsWithoutAccount: UnitOption[] }> {
  const rows = await db.orm.public.Account.where({ role: "lcd" })
    .select("id", "username", "lastLoginAt")
    .include("unit")
    .all();
  const accounts = rows.map(({ unit, ...account }) => ({
    ...account, unitId: unit!.id, unitName: unit!.name, driveFolderUrl: unit!.driveFolderUrl,
  }));
  const usedIds = new Set(accounts.map(({ unitId }) => unitId));
  return {
    accounts: accounts.toSorted((a, b) => a.unitName.localeCompare(b.unitName, "vi")),
    unitsWithoutAccount: LCD_UNITS.filter(({ id }) => !usedIds.has(id)),
  };
}

export interface CreateInput {
  unitId: string;
  username: string;
  driveFolderUrl: string;
  /** Tài khoản Đoàn trường đang thao tác. */
  actorId: string;
}

/** Cấp tài khoản cho LCĐ chưa có, kèm link thư mục Drive; mật khẩu do hệ thống sinh. */
export async function createLcdAccount(db: Database, { unitId, actorId, ...input }: CreateInput): Promise<Credentials> {
  const unit = LCD_UNITS.find(({ id }) => id === unitId);
  if (!unit) throw new LcdAccountError("Chọn Liên chi đoàn trong danh sách.");
  const username = parseUsername(input.username);
  const driveFolderUrl = parseDriveFolder(input.driveFolderUrl);
  const password = generatePassword();
  const passwordHash = await hashPassword(password);

  await db.transaction(async (tx) => {
    const { Account, Unit } = tx.orm.public;
    await Unit.createAndCount([unit], { onConflict: "skip", conflictOn: ["id"] });
    // Khóa đơn vị, để hai lần cấp cùng lúc cho một LCĐ phải chờ nhau.
    const { driveFolderUrl: oldUrl } = (await Unit.where({ id: unitId }).forUpdate().first())!;
    if (await Account.where({ unitId }).first()) throw new LcdAccountError(`${unit.name} đã có tài khoản.`);

    const count = await Account.createAndCount([{ username, passwordHash, role: "lcd", unitId }], {
      onConflict: "skip", conflictOn: ["username"],
    });
    if (count === 0) throw new LcdAccountError(`Tên đăng nhập "${username}" đã có người dùng.`);
    const { id } = (await Account.where({ unitId }).first())!;
    await recordChange(tx, {
      actorId, action: "account.create", entityType: "Account", entityId: id,
      oldValue: null, newValue: { username, unitId }, reason: CREATE_REASON,
    });
    if (driveFolderUrl !== oldUrl) {
      await saveDriveFolder(tx, { unitId, oldUrl, newUrl: driveFolderUrl, actorId, reason: CREATE_REASON });
    }
  });
  return { unitName: unit.name, username, password };
}

export interface ResetPasswordInput {
  accountId: string;
  actorId: string;
  reason: string;
}

/** Đặt mật khẩu mới do hệ thống sinh; phiên đang mở bằng mật khẩu cũ hết hiệu lực. */
export async function resetLcdPassword(
  db: Database,
  { accountId, actorId, reason }: ResetPasswordInput,
): Promise<Credentials> {
  requireReason(reason, "Nhập lý do đặt lại mật khẩu.");
  const password = generatePassword();
  const passwordHash = await hashPassword(password);

  return db.transaction(async (tx) => {
    const { Account } = tx.orm.public;
    // Chỉ tài khoản LCĐ: không đặt lại được mật khẩu Đoàn trường từ màn này.
    const account = await Account.where({ id: accountId, role: "lcd" }).include("unit").first();
    if (!account) throw new LcdAccountError("Không tìm thấy tài khoản Liên chi đoàn này. Tải lại trang rồi thử lại.");

    const { username } = account;
    await Account.where({ id: accountId }).updateFirst({ passwordHash });
    // Mật khẩu không được vào nhật ký, nên giá trị cũ và mới chỉ cho biết tài khoản nào.
    await recordChange(tx, {
      actorId, action: "account.reset-password", entityType: "Account", entityId: accountId,
      oldValue: { username }, newValue: { username }, reason,
    });
    return { unitName: account.unit!.name, username, password };
  });
}

export interface DriveFolderInput {
  unitId: string;
  driveFolderUrl: string;
  actorId: string;
  reason: string;
}

/** Đổi link thư mục Drive của LCĐ đã có tài khoản. */
export async function updateDriveFolder(
  db: Database,
  { unitId, driveFolderUrl, actorId, reason }: DriveFolderInput,
): Promise<void> {
  const newUrl = parseDriveFolder(driveFolderUrl);
  requireReason(reason, "Nhập lý do đổi link thư mục.");

  await db.transaction(async (tx) => {
    const unit = await tx.orm.public.Unit.where({ id: unitId }).forUpdate().first();
    if (!unit) throw new LcdAccountError("Không tìm thấy Liên chi đoàn này. Tải lại trang rồi thử lại.");
    if (unit.driveFolderUrl === newUrl) throw new LcdAccountError("Link mới giống link đang lưu.");
    await saveDriveFolder(tx, { unitId, oldUrl: unit.driveFolderUrl, newUrl, actorId, reason });
  });
}

interface DriveFolderChange {
  unitId: string;
  oldUrl: string | null;
  newUrl: string;
  actorId: string;
  reason: string;
}

async function saveDriveFolder(tx: Transaction, { unitId, oldUrl, newUrl, actorId, reason }: DriveFolderChange) {
  await tx.orm.public.Unit.where({ id: unitId }).updateFirst({ driveFolderUrl: newUrl });
  await recordChange(tx, {
    actorId, action: "unit.drive-folder", entityType: "Unit", entityId: unitId,
    oldValue: { driveFolderUrl: oldUrl }, newValue: { driveFolderUrl: newUrl }, reason,
  });
}

function parseUsername(value: string): string {
  const username = value.trim();
  if (!username) throw new LcdAccountError("Nhập tên đăng nhập.");
  if (username.length > MAX_USERNAME_LENGTH || !USERNAME.test(username)) {
    throw new LcdAccountError(
      `Tên đăng nhập chỉ gồm chữ thường không dấu, số, dấu chấm và gạch ngang, tối đa ${MAX_USERNAME_LENGTH} ký tự. Ví dụ: lcd.khoa-dien.`,
    );
  }
  return username;
}

function parseDriveFolder(value: string): string {
  const url = value.trim();
  if (!isGoogleDriveLink(url)) {
    throw new LcdAccountError("Link thư mục phải là link Google Drive, bắt đầu bằng https://drive.google.com.");
  }
  return url;
}

function requireReason(reason: string, message: string): void {
  if (!reason.trim()) throw new LcdAccountError(message);
}
