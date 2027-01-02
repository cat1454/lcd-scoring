import "dotenv/config";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { listChanges } from "@/modules/audit";
import { createAccounts, createTestDatabase, createYear, type Database, points, type Year } from "@/prisma/test-database";

import { listItems } from "./completeness";
import type { DeclarationDraft } from "./declaration";
import { getDeclarationVersion, getDeclarationVersions } from "./declaration-version";
import { readDossierContents } from "./dossier-contents";
import { saveDeclaration, saveScores } from "./draft-storage";
import { createScoreDraft } from "./self-scoring";
import { submitDossier } from "./submit-dossier";
import type { Condition } from "./types";
import { withdrawDossier } from "./withdraw-dossier";

/** Chỉ chạy khi có TEST_DATABASE_URL (xem README). */
const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;
const FIRST = "TC1.ND1.1";
const SECOND = "TC1.ND1.2";
const BONUS = "DT4";
const UNIT = "lcd-cntt";
const PAST = new Date("2020-01-01T00:00:00Z");

let db: Database;
let dropDatabase: (() => Promise<void>) | undefined;
let schoolUnionId: string;
const accountIds: Record<string, string> = {};
/** Mỗi test một năm học riêng, năm sau lớn hơn năm trước nên luôn là năm mới nhất. */
let startYear = 2100;
let year: Year;

beforeAll(async () => {
  if (!adminUrl) return;
  ({ db, drop: dropDatabase } = await createTestDatabase(adminUrl));
  schoolUnionId = await createAccounts(db);
  for (const { id, unitId } of await db.orm.public.Account.where({ role: "lcd" }).all()) accountIds[unitId!] = id;
}, SETUP_TIMEOUT_MS);

afterAll(() => dropDatabase?.(), SETUP_TIMEOUT_MS);

beforeEach(async () => {
  if (!adminUrl) return;
  startYear += 1;
  year = await createYear(db, startYear);
  await db.orm.public.ScoringItem.create({
    criteriaSetId: year.criteriaSet.id, kind: "bonus", code: BONUS, position: 100, title: "Giấy khen",
    maxPoints: points(9), scoringParams: { type: "PASS_FAIL", points: 9 }, dataSource: "unit_declaration",
    requiresDeclaration: true, requiredEvidence: ["certificate"], reviewChecks: [], countsActivityOnce: false,
  });
  await db.orm.public.CriteriaSet.where({ id: year.criteriaSet.id }).updateFirst({
    finalizedAt: new Date(), finalizedById: schoolUnionId,
  });
});

const owner = (unitId: string) => ({ unitId, accountId: accountIds[unitId], schoolYear: year.period.schoolYear });
const link = (evidenceName: string) => ({ url: "https://drive.google.com/bao-cao", evidenceNames: [evidenceName] });
const declare = async (code: string, changes: Partial<DeclarationDraft> = {}, unitId = UNIT) =>
  saveDeclaration(db, owner(unitId), code, {
    links: [link(code === BONUS ? "certificate" : "Báo cáo tổng kết")], activities: [], ...changes,
    openedVersion: getDeclarationVersion((await readItem(code, unitId)).entry),
  });
/** Mặc định như vừa mở màn rồi gửi ngay. */
const submit = async (
  scores: Record<string, string>,
  { boardConfirmed = true, unitId = UNIT, openedScores = {}, openedDeclarations = {} } = {},
) => {
  const items = listItems(await read(unitId));
  return submitDossier(db, owner(unitId), {
    scores, boardConfirmed, openedScores: { ...createScoreDraft(items), ...openedScores },
    openedDeclarations: { ...getDeclarationVersions(items), ...openedDeclarations },
  });
};

const read = async (unitId = UNIT) => (await readDossierContents(db, unitId))!;
async function readItem(code: string, unitId = UNIT): Promise<Condition> {
  return listItems(await read(unitId)).find((item) => item.code === code)!;
}

const listSubmissions = () => db.orm.public.DossierSubmission.where({ dossierId: year.dossiers.cntt.id }).all();
const countLogs = async () => (await db.orm.public.AuditLog.all()).length;
const setPeriodDeadline = (submissionDeadline: Date) =>
  db.orm.public.EvaluationPeriod.where({ id: year.period.id }).updateFirst({ submissionDeadline });
const setItemDeadline = (code: string, submissionDeadline: Date) =>
  db.orm.public.ScoringItem.where({ criteriaSetId: year.criteriaSet.id, code }).updateFirst({ submissionDeadline });

describe.skipIf(!adminUrl)("gửi hồ sơ", () => {
  beforeEach(async () => {
    await declare(FIRST);
  });

  it("nộp điều kiện và mục thưởng kê khai đủ kèm điểm vừa nhập; phần còn thiếu giữ Chưa nộp", async () => {
    await declare(BONUS);
    await declare(SECOND, { links: [] });
    const before = await readItem(FIRST);

    expect(await submit({ [FIRST]: "3", [BONUS]: "9" })).toEqual({ round: 1, itemCount: 2 });

    expect(await read()).toMatchObject({ status: "submitted" });
    expect(await readItem(FIRST)).toMatchObject({
      status: "submitted", submittedScore: 3, closedReason: expect.stringMatching(/đã nộp/),
      entry: { ...before.entry, selfScore: 3 },
    });
    expect(await readItem(BONUS)).toMatchObject({ status: "submitted", submittedScore: 9 });
    const missing = await readItem(SECOND);
    expect(missing).toMatchObject({ status: "not_submitted" });
    expect([missing.submittedScore, missing.closedReason]).toEqual([undefined, undefined]);
    expect(await listSubmissions()).toMatchObject([{ round: 1, boardConfirmed: true, submittedById: accountIds[UNIT], withdrawnAt: null }]);
  });

  it("ghi nhật ký lần gửi và từng mục, kèm điểm cũ và mới", async () => {
    await submit({ [FIRST]: "3" });

    const [submission] = await listSubmissions();
    const who = { reason: "Gửi hồ sơ lần 1", actor: { id: accountIds[UNIT] } };
    expect(await listChanges(db, { entityType: "DossierSubmission", entityId: submission.id })).toMatchObject([
      { ...who, action: "dossier.submit", oldValue: null, newValue: { round: 1, itemCount: 1 }, createdAt: expect.any(Date) },
    ]);
    const [entry] = await db.orm.public.DossierEntry.where({ dossierId: year.dossiers.cntt.id }).all();
    expect(await listChanges(db, { entityType: "DossierEntry", entityId: entry.id })).toMatchObject([
      {
        ...who, action: "entry.submit",
        oldValue: { status: "not_submitted", selfScore: null }, newValue: { status: "submitted", selfScore: 3 },
      },
    ]);
  });

});

describe.skipIf(!adminUrl)("phần nằm trong lần gửi", () => {
  beforeEach(async () => {
    await declare(FIRST);
  });

  it("điều kiện mất minh chứng sau khi nhập điểm chỉ bị bỏ lại, không làm hỏng cả lần gửi", async () => {
    await declare(SECOND);
    await saveScores(db, owner(UNIT), { [SECOND]: "5" });
    await declare(SECOND, { links: [] });

    expect(await submit({ [FIRST]: "3", [SECOND]: "5" })).toMatchObject({ itemCount: 1 });
    expect((await readItem(SECOND)).status).toBe("not_submitted");
  });

  it("chưa điều kiện nào đủ minh chứng vẫn gửi được, nhưng chỉ một lần", async () => {
    await declare(FIRST, { links: [] });

    expect(await submit({})).toEqual({ round: 1, itemCount: 0 });
    expect((await read()).status).toBe("submitted");
    await expect(submit({})).rejects.toThrow(/không có mục nào mới/);
  });

  it("chỉ gửi hồ sơ của đơn vị mình", async () => {
    await declare(FIRST, {}, "lcd-dien");
    await submit({ [FIRST]: "3" });

    expect(await read("lcd-dien")).toMatchObject({ status: "not_submitted" });
    expect((await readItem(FIRST, "lcd-dien")).status).toBe("not_submitted");
  });
});

describe.skipIf(!adminUrl)("từ chối gửi thì không lưu gì", () => {
  beforeEach(async () => {
    await declare(FIRST);
    await declare(SECOND);
  });

  it.each([
    ["chưa xác nhận Ban Chấp hành", { [FIRST]: "3", [SECOND]: "5" }, false, /xác nhận Ban Chấp hành/],
    ["còn ô điểm trống", { [FIRST]: "3" }, true, /Điều kiện 1.2: Chưa nhập điểm/],
    ["điểm vượt trần", { [FIRST]: "3", [SECOND]: "6" }, true, /Vượt điểm tối đa/],
  ])("%s", async (_case, scores, boardConfirmed, reason) => {
    const logs = await countLogs();
    await expect(submit(scores, { boardConfirmed })).rejects.toThrow(reason);

    expect(await listSubmissions()).toEqual([]);
    expect((await readItem(FIRST)).entry.selfScore).toBeUndefined();
    expect(await countLogs()).toBe(logs);
  });

  it("lỗi giữa chừng thì hủy cả lần gửi", async () => {
    const logs = await countLogs();
    const openedDeclarations = getDeclarationVersions(listItems(await read()));
    // Mọi bước đã ghi xong, nhưng giao dịch hỏng ngay trước khi hoàn tất.
    const broken = { transaction: (task: (tx: unknown) => unknown) => db.transaction(async (tx) => {
      await task(tx);
      throw new Error("mất kết nối");
    }) } as unknown as Database;
    await expect(submitDossier(broken, owner(UNIT), { scores: { [FIRST]: "3", [SECOND]: "5" }, openedScores: {}, openedDeclarations, boardConfirmed: true })).rejects.toThrow("mất kết nối");

    expect(await listSubmissions()).toEqual([]);
    expect(await readItem(FIRST)).toMatchObject({ status: "not_submitted" });
    expect(await countLogs()).toBe(logs);
  });
});

describe.skipIf(!adminUrl)("hồ sơ đã đổi so với màn đang mở", () => {
  beforeEach(async () => {
    await declare(FIRST);
    await declare(SECOND);
  });

  it("người khác vừa lưu điểm mới sau lúc mở màn thì không gửi đè điểm cũ", async () => {
    await declare(SECOND);
    await saveScores(db, owner(UNIT), { [FIRST]: "2", [SECOND]: "4" });

    const opened = { [FIRST]: "", [SECOND]: "" };
    await expect(submit({ [FIRST]: "3", [SECOND]: "5" }, { openedScores: opened })).rejects.toThrow(
      /^Điều kiện 1.1: nơi khác vừa lưu 2 điểm\.\n.*: nơi khác vừa lưu 4 điểm\./,
    );
    expect(await listSubmissions()).toEqual([]);
    expect(await readItem(FIRST)).toMatchObject({ status: "not_submitted", entry: { selfScore: 2 } });
  });

  it("người khác vừa thay link sau lúc mở màn thì không gửi khi chưa biết; mở lại màn thì gửi được", async () => {
    const openedDeclarations = getDeclarationVersions(listItems(await read()));
    await declare(FIRST, { links: [{ ...link("Báo cáo tổng kết"), url: "https://drive.google.com/khac" }] });

    const scores = { [FIRST]: "3", [SECOND]: "5" };
    await expect(submit(scores, { openedDeclarations })).rejects.toThrow(/^Điều kiện 1.1: nơi khác vừa sửa phần kê khai\.\nXem lại phần kê khai/);
    expect(await listSubmissions()).toEqual([]);
    expect(await submit(scores)).toMatchObject({ itemCount: 2 });
  });

  it("màn mở từ năm học cũ thì không gửi hồ sơ năm mới", async () => {
    const oldOwner = { ...owner(UNIT), schoolYear: "2099-2100" };
    const input = { scores: {}, openedScores: {}, openedDeclarations: {}, boardConfirmed: true };
    await expect(submitDossier(db, oldOwner, input)).rejects.toThrow(/^Màn này mở từ năm học 2099-2100/);
    expect(await listSubmissions()).toEqual([]);
  });
});

describe.skipIf(!adminUrl)("hạn nộp", () => {
  beforeEach(async () => {
    await declare(FIRST);
    await declare(SECOND);
  });

  it("hết hạn của kỳ thì không gửi và không sửa được nữa", async () => {
    await setPeriodDeadline(PAST);

    await expect(submit({ [FIRST]: "3", [SECOND]: "5" })).rejects.toThrow("Đã hết hạn nộp hồ sơ.");
    await expect(declare(FIRST, { links: [] })).rejects.toThrow("Đã hết hạn nộp hồ sơ.");
    expect(await listSubmissions()).toEqual([]);
  });

  it("mục có hạn riêng dài hơn vẫn gửi được sau hạn của kỳ", async () => {
    await setPeriodDeadline(PAST);
    await setItemDeadline(SECOND, new Date("2999-01-01T00:00:00Z"));

    expect(await submit({ [SECOND]: "5" })).toMatchObject({ itemCount: 1 });
    expect((await readItem(FIRST)).status).toBe("not_submitted");
    expect((await readItem(SECOND)).status).toBe("submitted");
  });

  it("quá hạn của kỳ thì không tạo lần gửi trống dù còn mục có hạn riêng chưa kê khai đủ", async () => {
    await setPeriodDeadline(PAST);
    await setItemDeadline(SECOND, new Date("2999-01-01T00:00:00Z"));
    await declare(SECOND, { links: [] });

    await expect(submit({})).rejects.toThrow(/^Đã hết hạn nộp hồ sơ/);
    expect(await listSubmissions()).toEqual([]);
  });

  it("mục đã hết hạn riêng thì bỏ lại, các mục khác vẫn gửi được", async () => {
    await setItemDeadline(SECOND, PAST);

    expect(await submit({ [FIRST]: "3" })).toMatchObject({ itemCount: 1 });
    expect(await readItem(SECOND)).toMatchObject({ status: "not_submitted", closedReason: "Đã hết hạn nộp hồ sơ." });
  });
});

describe.skipIf(!adminUrl)("gửi nhiều lần", () => {
  beforeEach(async () => {
    await declare(FIRST);
  });

  it("bấm hai lần chỉ tạo một lần gửi", async () => {
    const results = await Promise.allSettled([submit({ [FIRST]: "3" }), submit({ [FIRST]: "3" })]);

    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await listSubmissions()).toHaveLength(1);
  });

  it("mục kê khai xong sau lần gửi đầu thì gửi thêm được, không đụng tới mục đã nộp", async () => {
    await submit({ [FIRST]: "3" });
    await declare(SECOND);

    expect(await submit({ [FIRST]: "1", [SECOND]: "5" })).toEqual({ round: 2, itemCount: 1 });
    expect((await readItem(FIRST)).submittedScore).toBe(3);
    expect((await readItem(SECOND)).submittedScore).toBe(5);
  });

  it("đã rút rồi gửi lại thì giữ nguyên lần đã gửi, nhật ký có điểm cũ", async () => {
    await submit({ [FIRST]: "3" });
    await withdrawDossier(db, owner(UNIT), { round: 1, reason: "Sửa minh chứng" });
    expect(await read()).toMatchObject({ status: "not_submitted" });
    expect((await readItem(FIRST)).submittedScore).toBeUndefined();

    expect(await submit({ [FIRST]: "2" })).toEqual({ round: 2, itemCount: 1 });

    const rounds = await db.orm.public.EntrySubmission.where({ dossierId: year.dossiers.cntt.id })
      .orderBy((row) => row.round.asc()).include("links").all();
    expect(rounds.map(({ selfScore, links }) => [selfScore?.toNumber(), links.length])).toEqual([[3, 1], [2, 1]]);
    const [latest] = await listChanges(db, { entityType: "DossierEntry", entityId: rounds[0].entryId });
    expect(latest).toMatchObject({ reason: "Gửi hồ sơ lần 2", oldValue: { selfScore: 3 }, newValue: { selfScore: 2 } });
  });
});
