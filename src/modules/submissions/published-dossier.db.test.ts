import "dotenv/config";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createAccounts, createTestDatabase, createYear, type Database, points, type Year } from "@/prisma/test-database";

import { listItems } from "./completeness";
import { getDeclarationVersion, getDeclarationVersions } from "./declaration-version";
import { readDossierContents } from "./dossier-contents";
import { type DraftOwner, runOnDossier, saveDeclaration, saveScores } from "./draft-storage";
import { resendDossier } from "./feedback/resend-dossier";
import type { Transaction } from "./open-dossier";
import { createScoreDraft, isScorable } from "./self-scoring";
import { sendItems, submitDossier } from "./submit-dossier";
import { withdrawDossier } from "./withdraw-dossier";

/** Chỉ chạy khi có TEST_DATABASE_URL (xem README). */
const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;
const SENT = "TC1.ND1.1";
const BONUS = "DT4";
/** lcd-cntt đã có hồ sơ, lcd-xaydung thì chưa. */
const OPENED = "lcd-cntt";
const UNOPENED = "lcd-xaydung";
const PUBLISHED = /^Đoàn trường đã công bố xếp loại/;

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

/** lcd-cntt đã gửi một điều kiện và kê khai đủ một mục thưởng mà chưa gửi. */
beforeEach(async () => {
  if (!adminUrl) return;
  startYear += 1;
  year = await createYear(db, startYear);
  await db.orm.public.ScoringItem.create({
    criteriaSetId: year.criteriaSet.id, kind: "bonus", code: BONUS, position: 100, title: "Giấy khen",
    maxPoints: points(9), scoringParams: { type: "PASS_FAIL", points: 9 }, dataSource: "unit_declaration",
    requiresDeclaration: true, requiredEvidence: ["Giấy khen"], reviewChecks: [], countsActivityOnce: false,
  });
  await db.orm.public.CriteriaSet.where({ id: year.criteriaSet.id }).updateFirst({
    finalizedAt: new Date(), finalizedById: schoolUnionId,
  });
  await (await openDeclaration(SENT))();
  await (await openSubmission({ [SENT]: "3" }))();
  await (await openDeclaration(BONUS))();
});

const owner = (unitId = OPENED): DraftOwner => ({ unitId, accountId: accountIds[unitId], schoolYear: year.period.schoolYear });
const read = async (unitId = OPENED) => (await readDossierContents(db, unitId))!;
const readItem = async (code: string, unitId = OPENED) => listItems(await read(unitId)).find((item) => item.code === code)!;

/** Mở màn Kê khai, trả về thao tác bấm lưu. */
async function openDeclaration(code: string, unitId = OPENED, name = "minh-chung") {
  const { entry, requiredEvidence } = await readItem(code, unitId);
  const links = [{ url: `https://drive.google.com/${name}`, evidenceNames: requiredEvidence }];
  return () => saveDeclaration(db, owner(unitId), code, { links, activities: [], openedVersion: getDeclarationVersion(entry) });
}

/** Mở màn Tự chấm, trả về thao tác bấm gửi. */
async function openSubmission(scores: Record<string, string>, send = submitDossier) {
  const items = listItems(await read());
  return () => send(db, owner(), {
    scores, boardConfirmed: true, openedScores: createScoreDraft(items), openedDeclarations: getDeclarationVersions(items),
  });
}

/** Khóa theo đúng thứ tự của module ranking: kỳ, hồ sơ, rồi từng mục. */
async function lockForPublishing(tx: Transaction) {
  const { DossierEntry, Dossier, EvaluationPeriod } = tx.orm.public;
  await EvaluationPeriod.where({ id: year.period.id }).forUpdate().first();
  await Dossier.where({ periodId: year.period.id }).orderBy((row) => row.id.asc()).forUpdate().all();
  return DossierEntry.where({ dossierId: year.dossiers.cntt.id }).orderBy((row) => row.id.asc()).forUpdate().all();
}

/** Công bố: mục đã nộp có điểm và bị khóa, mục chưa nộp giữ nguyên. */
async function publish(tx: Transaction): Promise<void> {
  await tx.orm.public.DossierEntry.where({ dossierId: year.dossiers.cntt.id, status: "submitted" }).updateAll({
    status: "locked", officialScore: points(3), scoredById: schoolUnionId, scoredAt: new Date(),
  });
  await tx.orm.public.EvaluationPeriod.where({ id: year.period.id }).updateFirst({ publishedAt: new Date(), status: "locked" });
}

async function reopen(): Promise<void> {
  await db.orm.public.DossierEntry.where({ dossierId: year.dossiers.cntt.id, status: "locked" }).updateAll({ status: "scored" });
  await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).updateFirst({ publishedAt: null, status: "reviewing" });
}

/** Mọi bảng một thao tác của Liên chi đoàn có thể ghi vào. */
async function readEverything() {
  const { Activity, AuditLog, Dossier, DossierEntry, DossierSubmission, EntrySubmission, EvidenceLink } = db.orm.public;
  const tables = [Activity, AuditLog, Dossier, DossierEntry, DossierSubmission, EntrySubmission, EvidenceLink];
  const rows = [];
  for (const table of tables) rows.push((await table.all()).map((row) => JSON.stringify(row)).sort());
  return rows;
}

const getError = (error: Error) => error.message;
const waitForLock = () => new Promise((resolve) => setTimeout(resolve, 300));

describe.skipIf(!adminUrl)("đã công bố xếp loại", () => {
  it("từ chối lưu nháp, gửi, gửi lại và rút từ màn mở trước lúc công bố, không đổi dữ liệu nào", async () => {
    const actions = {
      "lưu kê khai": await openDeclaration(BONUS, OPENED, "da-sua"),
      "lưu điểm": () => saveScores(db, owner(), { [BONUS]: "9" }),
      "gửi": await openSubmission({ [BONUS]: "9" }),
      "gửi lại": await openSubmission({ [BONUS]: "9" }, resendDossier),
      "rút": () => withdrawDossier(db, owner(), { round: 1, reason: "Dán nhầm link" }),
      "lưu lần đầu của đơn vị chưa có hồ sơ": await openDeclaration(BONUS, UNOPENED),
    };
    await db.transaction(publish);
    const before = await readEverything();

    for (const [name, act] of Object.entries(actions)) await expect(act(), name).rejects.toThrow(PUBLISHED);
    expect(await readEverything()).toEqual(before);
  });

  it("mọi mục báo đã công bố; mở lại thì mục chưa nộp làm tiếp được", async () => {
    await db.transaction(publish);
    for (const { code, closedReason } of listItems(await read())) expect(closedReason, code).toMatch(PUBLISHED);

    await reopen();
    expect((await readItem(BONUS)).closedReason).toBeUndefined();
    expect((await readItem(SENT)).closedReason).toMatch(/đã chấm/);
    expect(await (await openSubmission({ [BONUS]: "9" }))()).toEqual({ round: 2, itemCount: 1 });
  });

  it("mở lại mà đã hết hạn nộp thì vẫn không nộp được", async () => {
    await db.transaction(publish);
    await reopen();
    await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).updateFirst({
      submissionDeadline: new Date("2020-01-01T00:00:00Z"),
    });

    await expect((await openSubmission({ [BONUS]: "9" }))()).rejects.toThrow("Đã hết hạn nộp hồ sơ.");
  });
});

describe.skipIf(!adminUrl)("ghi đúng lúc Đoàn trường đang công bố", () => {
  it("gửi hồ sơ và mọi thao tác ghi khác đều chờ công bố xong rồi bị từ chối", async () => {
    const submit = await openSubmission({ [BONUS]: "9" });
    let writing: Promise<unknown[]> | undefined;
    await db.transaction(async (tx) => {
      await lockForPublishing(tx);
      // Gọi thẳng runOnDossier: gửi hồ sơ còn xét hạn của từng mục nên không cho thấy chỗ chặn chung có đúng không.
      writing = Promise.all([submit(), runOnDossier(db, owner(), async () => "đã ghi")].map((task) => task.catch(getError)));
      await waitForLock();
      await publish(tx);
    });

    expect(await writing).toEqual([expect.stringMatching(PUBLISHED), expect.stringMatching(PUBLISHED)]);
    expect(await readItem(BONUS)).toMatchObject({ status: "not_submitted", submittedScore: undefined });
  });

  it("đơn vị chưa có hồ sơ cũng chờ rồi bị từ chối, không tạo hồ sơ", async () => {
    const save = await openDeclaration(BONUS, UNOPENED);
    let saving: Promise<unknown> | undefined;
    await db.transaction(async (tx) => {
      await lockForPublishing(tx);
      saving = save().catch(getError);
      await waitForLock();
      await publish(tx);
    });

    expect(await saving).toMatch(PUBLISHED);
    expect(await db.orm.public.Dossier.where({ periodId: year.period.id, unitId: UNOPENED }).all()).toEqual([]);
  });

  it("gửi đến trước thì công bố chờ gửi xong rồi thấy cả mục vừa nộp, không khóa chéo", async () => {
    let locking: ReturnType<typeof lockForPublishing> | undefined;
    await runOnDossier(db, owner(), async (context) => {
      await sendItems(context, context.items.filter(isScorable), { scores: { [BONUS]: "9" }, boardConfirmed: true });
      locking = db.transaction(lockForPublishing);
      await waitForLock();
    });

    expect((await locking)!.map(({ status }) => status)).toEqual(["submitted", "submitted"]);
  });
});
