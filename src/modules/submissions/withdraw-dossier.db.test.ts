import "dotenv/config";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { listChanges } from "@/modules/audit";
import { createAccounts, createTestDatabase, createYear, type Database, points, type Year } from "@/prisma/test-database";

import { listItems } from "./completeness";
import { getDeclarationVersion, getDeclarationVersions } from "./declaration-version";
import { readDossierContents } from "./dossier-contents";
import { type DraftOwner, saveDeclaration } from "./draft-storage";
import { submitDossier } from "./submit-dossier";
import type { Condition } from "./types";
import { withdrawDossier } from "./withdraw-dossier";

/** Chỉ chạy khi có TEST_DATABASE_URL (xem README). */
const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;
const FIRST = "TC1.ND1.1";
const SECOND = "TC1.ND1.2";
const THIRD = "TC1.ND1.3";
const UNIT = "lcd-cntt";
const REASON = "Dán nhầm link";
const PAST = new Date("2020-01-01T00:00:00Z");
const CHANGED = "Điều kiện vừa đổi trạng thái";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

let db: Database;
let dropDatabase: (() => Promise<void>) | undefined;
let schoolUnionId: string;
let accountId: string;
let owner: DraftOwner;
/** Mỗi test một năm học riêng, năm sau lớn hơn năm trước nên luôn là năm mới nhất. */
let startYear = 2100;
let year: Year;

beforeAll(async () => {
  if (!adminUrl) return;
  ({ db, drop: dropDatabase } = await createTestDatabase(adminUrl));
  schoolUnionId = await createAccounts(db);
  accountId = (await db.orm.public.Account.where({ username: UNIT }).first())!.id;
}, SETUP_TIMEOUT_MS);

afterAll(() => dropDatabase?.(), SETUP_TIMEOUT_MS);

/** Hồ sơ đã gửi lần 1 gồm hai điều kiện, 3 và 5 điểm. */
beforeEach(async () => {
  if (!adminUrl) return;
  startYear += 1;
  year = await createYear(db, startYear);
  owner = { unitId: UNIT, accountId, schoolYear: year.period.schoolYear };
  await db.orm.public.CriteriaSet.where({ id: year.criteriaSet.id }).updateFirst({
    finalizedAt: new Date(), finalizedById: schoolUnionId,
  });
  await declare(FIRST);
  await declare(SECOND);
  await submit({ [FIRST]: "3", [SECOND]: "5" });
});

const declare = async (code: string, name = "bao-cao") =>
  saveDeclaration(db, owner, code, {
    links: [{ url: `https://drive.google.com/${name}`, evidenceNames: ["Báo cáo tổng kết"] }], activities: [],
    openedVersion: getDeclarationVersion((await readItem(code)).entry),
  });
const submit = async (scores: Record<string, string>) => {
  const items = listItems(await read());
  const openedScores = Object.fromEntries(
    items.map(({ code, entry }) => [code, entry.selfScore?.toString() ?? ""]),
  );
  return submitDossier(db, owner, {
    scores, openedScores, openedDeclarations: getDeclarationVersions(items), boardConfirmed: true,
  });
};
const withdraw = (round = 1) => withdrawDossier(db, owner, { round, reason: REASON });

const read = async () => (await readDossierContents(db, UNIT))!;
const readItem = async (code: string): Promise<Condition> => listItems(await read()).find((item) => item.code === code)!;
const listSendings = () =>
  db.orm.public.DossierSubmission.where({ dossierId: year.dossiers.cntt.id }).orderBy((row) => row.round.asc()).all();
const countLogs = async () => (await db.orm.public.AuditLog.all()).length;

async function findEntry(code: string) {
  const { DossierEntry, ScoringItem } = db.orm.public;
  const item = await ScoringItem.where({ criteriaSetId: year.criteriaSet.id, code }).first();
  return (await DossierEntry.where({ dossierId: year.dossiers.cntt.id, itemId: item!.id }).first())!;
}

/** Đoàn trường chấm một mục, như #25 sẽ làm: khóa mục, xem lại trạng thái rồi mới ghi. */
async function score(tx: Transaction, entryId: string): Promise<void> {
  const { DossierEntry } = tx.orm.public;
  const entry = await DossierEntry.where({ id: entryId }).forUpdate().first();
  if (entry!.status !== "submitted") throw new Error(CHANGED);
  await DossierEntry.where({ id: entryId }).updateFirst({
    status: "scored", officialScore: points(1), scoredById: schoolUnionId, scoredAt: new Date(),
  });
}

describe.skipIf(!adminUrl)("rút hồ sơ", () => {
  it("hồ sơ về Chưa gửi, mục đã nộp về Chưa nộp và sửa tiếp được trên phần đã kê khai", async () => {
    const before = await readItem(FIRST);
    await withdraw();

    expect((await read()).status).toBe("not_submitted");
    const item = await readItem(FIRST);
    expect(item).toMatchObject({ status: "not_submitted", entry: before.entry });
    expect([item.submittedScore, item.closedReason]).toEqual([undefined, undefined]);

    await declare(FIRST, "da-sua");
    expect(await submit({ [FIRST]: "2", [SECOND]: "5" })).toEqual({ round: 2, itemCount: 2 });
    expect((await read()).status).toBe("submitted");
  });

  it("giữ nguyên mọi lần đã gửi, ghi thời điểm, người rút và lý do", async () => {
    await declare(THIRD);
    await submit({ [THIRD]: "1" });
    const before = await db.orm.public.EntrySubmission.where({ dossierId: year.dossiers.cntt.id }).include("links").all();
    await withdraw(2);

    const withdrawal = { withdrawnAt: expect.any(Date), withdrawnById: owner.accountId, withdrawalReason: REASON };
    const sendings = await listSendings();
    expect(sendings).toMatchObject([{ round: 1, ...withdrawal }, { round: 2, ...withdrawal }]);
    expect(sendings[0].withdrawnAt).toEqual(sendings[1].withdrawnAt);
    expect(await db.orm.public.EntrySubmission.where({ dossierId: year.dossiers.cntt.id }).include("links").all()).toEqual(before);
    expect((await readItem(THIRD)).status).toBe("not_submitted");
  });

  it("lần đã rút từ trước thì không bị ghi lại", async () => {
    await withdraw();
    const [first] = await listSendings();
    await submit({ [FIRST]: "3", [SECOND]: "5" });
    await withdrawDossier(db, owner, { round: 2, reason: "Lý do khác" });

    expect((await listSendings())[0]).toEqual(first);
  });

  it("ghi nhật ký lần rút và từng mục, kèm lý do đã nhập", async () => {
    await withdraw();

    const who = { reason: REASON, actor: { id: owner.accountId } };
    const [sending] = await listSendings();
    const [withdrawn] = await listChanges(db, { entityType: "DossierSubmission", entityId: sending.id });
    expect(withdrawn).toMatchObject({
      ...who, action: "dossier.withdraw",
      oldValue: { withdrawnAt: null }, newValue: { withdrawnAt: sending.withdrawnAt!.toISOString() },
    });
    const [entry] = await listChanges(db, { entityType: "DossierEntry", entityId: (await findEntry(FIRST)).id });
    expect(entry).toMatchObject({
      ...who, action: "entry.withdraw",
      oldValue: { status: "submitted", selfScore: 3 }, newValue: { status: "not_submitted", selfScore: 3 },
    });
  });
});

describe.skipIf(!adminUrl)("từ chối rút thì không đổi gì", () => {
  async function expectRejected(reason: string | RegExp, round = 1) {
    const [logs, { status }] = [await countLogs(), await read()];
    await expect(withdraw(round)).rejects.toThrow(reason);
    expect(await countLogs()).toBe(logs);
    expect((await read()).status).toBe(status);
  }

  it("hết hạn nộp của kỳ", async () => {
    await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).updateFirst({ submissionDeadline: PAST });
    expect((await read()).withdrawal).toEqual({ round: 1, blockedReason: expect.stringMatching(/hết hạn nộp/) });
    await expectRejected(/hết hạn nộp/);
  });

  it("Đoàn trường đã chấm hoặc phản hồi một mục đã nộp", async () => {
    expect((await read()).withdrawal).toEqual({ round: 1 });
    const { id } = await findEntry(SECOND);
    await db.orm.public.Feedback.create({ entryId: id, authorId: schoolUnionId, content: "Nhớ kèm ảnh" });
    await expectRejected(/đã chấm hoặc phản hồi/);
    await db.transaction((tx) => score(tx, id));
    await expectRejected(/đã chấm hoặc phản hồi/);
    expect((await readItem(FIRST)).status).toBe("submitted");
  });

  it("chưa gửi, hoặc người khác vừa rút", async () => {
    await withdraw();
    expect((await read()).withdrawal).toBeUndefined();
    await expectRejected(/chưa gửi/);
  });

  it("người khác vừa gửi thêm mà người rút chưa thấy", async () => {
    await declare(THIRD);
    await submit({ [THIRD]: "1" });
    await expectRejected(/vừa gửi thêm/);
  });
});

describe.skipIf(!adminUrl)("rút đúng lúc có thao tác khác", () => {
  it("bấm hai lần chỉ rút một lần", async () => {
    const results = await Promise.allSettled([withdraw(), withdraw()]);
    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
  });

  it("Đoàn trường đang lưu điểm dở thì chờ rồi từ chối rút", async () => {
    const { id } = await findEntry(FIRST);
    let withdrawing: Promise<unknown> | undefined;
    await db.transaction(async (tx) => {
      await score(tx, id);
      withdrawing = withdraw().catch((error: Error) => error.message);
      await new Promise((resolve) => setTimeout(resolve, 300));
    });

    expect(await withdrawing).toMatch(/đã chấm hoặc phản hồi/);
    expect((await readItem(FIRST)).status).toBe("scored");
  });

  it("rút và chấm cùng lúc thì chỉ một bên thành công", async () => {
    const { id } = await findEntry(SECOND);
    const [withdrawn, scored] = await Promise.allSettled([withdraw(), db.transaction((tx) => score(tx, id))]);

    expect([withdrawn.status, scored.status].sort()).toEqual(["fulfilled", "rejected"]);
    const { status, hasScore } = await findEntry(SECOND).then((entry) => ({ ...entry, hasScore: entry.officialScore !== null }));
    expect([status, hasScore]).toEqual(scored.status === "fulfilled" ? ["scored", true] : ["not_submitted", false]);
  });
});
