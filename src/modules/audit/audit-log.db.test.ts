import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createAccounts, createTestDatabase, type Database } from "@/prisma/test-database";

import * as audit from ".";
import { listChanges, recordChange, type AuditedEntity, type Change } from ".";

/** Chỉ chạy khi có TEST_DATABASE_URL (xem README). */
const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;

let db: Database;
let dropDatabase: (() => Promise<void>) | undefined;
let schoolUnionId: string;

beforeAll(async () => {
  if (!adminUrl) return;
  ({ db, drop: dropDatabase } = await createTestDatabase(adminUrl));
  schoolUnionId = await createAccounts(db);
  await db.orm.public.Unit.create({ id: "lcd-hoa", name: "lcd-hoa" });
}, SETUP_TIMEOUT_MS);

afterAll(() => dropDatabase?.(), SETUP_TIMEOUT_MS);

const unitEntity = (entityId: string): AuditedEntity => ({ entityType: "Unit", entityId });

interface RenameOptions {
  change?: Partial<Change>;
  /** Chạy khi giao dịch đã mở nhưng chưa đổi gì. */
  beforeUpdate?: () => Promise<void>;
  afterRecord?: () => void;
}

/** Đổi tên một LCĐ kèm nhật ký trong cùng giao dịch, như các module khác sẽ làm. */
function renameUnit(id: string, name: string, { change, beforeUpdate, afterRecord }: RenameOptions = {}) {
  return db.transaction(async (tx) => {
    const unit = await tx.orm.public.Unit.where({ id }).first();
    await beforeUpdate?.();
    await tx.orm.public.Unit.where({ id }).updateFirst({ name });
    await recordChange(tx, {
      ...unitEntity(id),
      actorId: schoolUnionId,
      action: "unit.rename",
      oldValue: { name: unit!.name },
      newValue: { name },
      reason: "Sửa tên cho đúng",
      ...change,
    });
    afterRecord?.();
  });
}

const unitName = async (id: string) => (await db.orm.public.Unit.where({ id }).first())?.name;

it("module chỉ có hàm thêm và đọc, không có sửa hay xóa", () => {
  expect(Object.keys(audit).sort()).toEqual(["listChanges", "recordChange"]);
});

describe.skipIf(!adminUrl)("recordChange", () => {
  it("lưu ai, lúc nào, đối tượng, giá trị cũ, giá trị mới và lý do", async () => {
    await renameUnit("lcd-cntt", "LCĐ khoa CNTT", { change: { reason: "  Sửa tên cho đúng\n" } });

    const changes = await listChanges(db, unitEntity("lcd-cntt"));

    expect(changes).toEqual([
      {
        id: expect.any(String),
        action: "unit.rename",
        oldValue: { name: "lcd-cntt" },
        newValue: { name: "LCĐ khoa CNTT" },
        reason: "Sửa tên cho đúng",
        createdAt: expect.any(Date),
        actor: { id: schoolUnionId, username: "doantruong", role: "doan-truong", unitId: null },
      },
    ]);
  });

  it("thay đổi thất bại thì không để lại nhật ký", async () => {
    const failing = renameUnit("lcd-dien", "LCĐ khoa Điện", {
      afterRecord: () => {
        throw new Error("lỗi sau khi ghi nhật ký");
      },
    });

    await expect(failing).rejects.toThrow("lỗi sau khi ghi nhật ký");
    expect(await listChanges(db, unitEntity("lcd-dien"))).toEqual([]);
    expect(await unitName("lcd-dien")).toBe("lcd-dien");
  });

  it.each([
    ["lý do chỉ có khoảng trắng", { reason: " \t\n" }, /phải có lý do/],
    ["người làm không có thật", { actorId: "00000000-0000-7000-8000-000000000000" }, /AuditLog_actorId_fkey/],
  ])("không ghi được nhật ký thì thay đổi bị hủy: %s", async (_name, change, message) => {
    await expect(renameUnit("lcd-dien", "LCĐ khoa Điện", { change })).rejects.toThrow(message);
    expect(await unitName("lcd-dien")).toBe("lcd-dien");
  });

  it("không nhận kết nối nằm ngoài giao dịch", () => {
    // @ts-expect-error: phải truyền giao dịch đang mở, truyền db là lỗi khi biên dịch.
    const callOutsideTransaction = () => recordChange(db, {} as Change);
    expect(callOutsideTransaction).toBeTypeOf("function");
  });
});

describe.skipIf(!adminUrl)("listChanges", () => {
  it("trả về thay đổi của đúng đối tượng, mới nhất trước", async () => {
    await renameUnit("lcd-xaydung", "Tên một");
    await renameUnit("lcd-xaydung", "Tên hai");
    await db.transaction((tx) =>
      recordChange(tx, {
        entityType: "Account", entityId: "lcd-xaydung", actorId: schoolUnionId, action: "account.create",
        oldValue: null, newValue: { username: "x" }, reason: "Trùng id, khác loại đối tượng",
      }),
    );

    const changes = await listChanges(db, unitEntity("lcd-xaydung"));

    expect(changes.map(({ newValue }) => newValue)).toEqual([{ name: "Tên hai" }, { name: "Tên một" }]);
  });

  it("giao dịch mở trước nhưng đổi sau thì vẫn đứng trên", async () => {
    await renameUnit("lcd-hoa", "Đổi sau", { beforeUpdate: () => renameUnit("lcd-hoa", "Đổi trước") });

    const changes = await listChanges(db, unitEntity("lcd-hoa"));

    expect(await unitName("lcd-hoa")).toBe("Đổi sau");
    expect(changes.map(({ newValue }) => newValue)).toEqual([{ name: "Đổi sau" }, { name: "Đổi trước" }]);
  });
});
