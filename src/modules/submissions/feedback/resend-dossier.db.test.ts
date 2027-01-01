import "dotenv/config";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { listChanges } from "@/modules/audit";
import { createAccounts, createTestDatabase, createYear, type Database, type Year } from "@/prisma/test-database";

import { listItems } from "../completeness";
import type { ActivityDraft } from "../declaration";
import { getDeclarationVersion, getDeclarationVersions } from "../declaration-version";
import { readDossierContents } from "../dossier-contents";
import { type DraftOwner, saveDeclaration } from "../draft-storage";
import { submitDossier } from "../submit-dossier";
import type { Condition } from "../types";
import { resendDossier } from "./resend-dossier";

/** Chỉ chạy khi có TEST_DATABASE_URL (xem README). */
const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;
const FIRST = "TC1.ND1.1";
const SECOND = "TC1.ND1.2";
const THIRD = "TC1.ND1.3";
const UNIT = "lcd-cntt";
const FUTURE = new Date("2999-01-01T00:00:00Z");
const PAST = new Date("2020-01-01T00:00:00Z");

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
  await declare(FIRST, "lan-dau");
  await declare(SECOND, "lan-dau");
  const scores = { [FIRST]: "3", [SECOND]: "5" };
  await submitDossier(db, owner, { scores, openedScores: {}, openedDeclarations: await readVersions(), boardConfirmed: true });
});

const declare = async (code: string, name: string, activities: ActivityDraft[] = []) =>
  saveDeclaration(db, owner, code, {
    links: [{ url: `https://drive.google.com/${name}`, evidenceNames: ["Báo cáo tổng kết"] }], activities,
    openedVersion: getDeclarationVersion((await readItem(code)).entry),
  });
/** Mặc định như vừa mở màn rồi gửi ngay. */
const resend = async (
  scores: Record<string, string>,
  { boardConfirmed = true, openedScores = {}, openedDeclarations = {} } = {},
) =>
  resendDossier(db, owner, {
    scores, openedScores: { [FIRST]: "3", [SECOND]: "5", ...openedScores },
    openedDeclarations: { ...(await readVersions()), ...openedDeclarations }, boardConfirmed,
  });

const read = async () => (await readDossierContents(db, UNIT))!;
const readItem = async (code: string): Promise<Condition> => listItems(await read()).find((item) => item.code === code)!;
const readVersions = async () => getDeclarationVersions(listItems(await read()));
const countSendings = async () => (await read()).sendings.length;

async function findEntry(code: string) {
  const { DossierEntry, ScoringItem } = db.orm.public;
  const item = await ScoringItem.where({ criteriaSetId: year.criteriaSet.id, code }).first();
  return (await DossierEntry.where({ dossierId: year.dossiers.cntt.id, itemId: item!.id }).first())!;
}

/** Đoàn trường trả lại một mục, như #25 sẽ làm. */
async function returnItem(code: string, supplementDeadline = FUTURE) {
  const { DossierEntry, EntrySubmission, Feedback } = db.orm.public;
  const { id: entryId } = await findEntry(code);
  const sent = await EntrySubmission.where({ entryId }).where((row) => row.dossierSubmissionId.isNotNull())
    .orderBy((row) => row.round.desc()).first();
  await Feedback.create({ entryId, entrySubmissionId: sent!.id, authorId: schoolUnionId, content: "Thiếu ảnh", supplementDeadline });
  await DossierEntry.where({ id: entryId }).updateFirst({ status: "needs_supplement" });
}

describe.skipIf(!adminUrl)("sửa mục bị trả lại", () => {
  it("chỉ mở lại mục bị trả lại; bản sửa là lần nộp mới, giữ điểm cũ và không đụng lần đã gửi", async () => {
    await returnItem(FIRST);
    expect(await readItem(FIRST)).toMatchObject({ status: "needs_supplement", submittedScore: 3 });
    expect((await readItem(FIRST)).closedReason).toBeUndefined();

    await declare(FIRST, "da-sua");
    await expect(declare(SECOND, "da-sua")).rejects.toThrow(/đã nộp/);

    const rows = await db.orm.public.EntrySubmission.where({ entryId: (await findEntry(FIRST)).id })
      .orderBy((row) => row.round.asc()).include("links").all();
    expect(rows.map(({ round, links, selfScore }) => [round, links[0].url, selfScore?.toNumber()])).toEqual([
      [1, "https://drive.google.com/lan-dau", 3], [2, "https://drive.google.com/da-sua", 3],
    ]);
    expect(await readItem(FIRST)).toMatchObject({ status: "needs_supplement", draftedAt: expect.any(Date) });
  });

  it("theo hạn bổ sung của lần trả lại mới nhất, không theo hạn nộp của kỳ", async () => {
    await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).updateFirst({ submissionDeadline: PAST });
    await returnItem(FIRST, PAST);
    await expect(declare(FIRST, "da-sua")).rejects.toThrow("Đã hết hạn bổ sung mục này.");

    await returnItem(FIRST, FUTURE);
    await declare(FIRST, "da-sua");
    expect(await resend({ [FIRST]: "2" })).toMatchObject({ itemCount: 1 });
  });

  it("phản hồi không có hạn viết sau lần trả lại không làm mất hạn bổ sung", async () => {
    await returnItem(FIRST);
    await db.orm.public.Feedback.create({ entryId: (await findEntry(FIRST)).id, authorId: schoolUnionId, content: "Nhớ kèm ảnh" });
    await declare(FIRST, "da-sua");
    expect(await resend({ [FIRST]: "3" })).toMatchObject({ itemCount: 1 });
  });
});

describe.skipIf(!adminUrl)("gửi lại hồ sơ", () => {
  beforeEach(async () => {
    await returnItem(FIRST);
    await returnItem(SECOND);
    await declare(FIRST, "da-sua");
  });

  it("gửi phần đã bổ sung; phần còn lại vẫn Cần bổ sung và gửi tiếp được", async () => {
    expect(await resend({ [FIRST]: "2" })).toEqual({ round: 2, itemCount: 1 });
    expect(await readItem(FIRST)).toMatchObject({ status: "submitted", submittedScore: 2 });
    expect((await readItem(FIRST)).draftedAt).toBeUndefined();
    expect(await readItem(SECOND)).toMatchObject({ status: "needs_supplement", submittedScore: 5 });
    expect((await read()).status).toBe("needs_supplement");

    await declare(SECOND, "da-sua");
    expect(await resend({ [SECOND]: "4" })).toEqual({ round: 3, itemCount: 1 });
    expect((await read()).status).toBe("reviewing");
  });

  it("ghi nhật ký lần gửi và từng mục, kèm trạng thái và điểm cũ, mới", async () => {
    await resend({ [FIRST]: "2" });

    const who = { reason: "Gửi hồ sơ lần 2", actor: { id: owner.accountId } };
    const [latest] = await listChanges(db, { entityType: "DossierEntry", entityId: (await findEntry(FIRST)).id });
    expect(latest).toMatchObject({
      ...who, action: "entry.submit",
      oldValue: { status: "needs_supplement", selfScore: 3 }, newValue: { status: "submitted", selfScore: 2 },
    });
  });

  it("không kéo theo mục mới kê khai chưa từng gửi", async () => {
    await declare(THIRD, "muc-moi");
    expect(await resend({ [FIRST]: "2" })).toMatchObject({ itemCount: 1 });
    expect((await readItem(THIRD)).status).toBe("not_submitted");
  });

  it("gửi từ màn Tự chấm không kéo theo mục đang bổ sung", async () => {
    await declare(THIRD, "muc-moi");
    const input = { scores: { [THIRD]: "1" }, openedScores: {}, openedDeclarations: await readVersions(), boardConfirmed: true };
    expect(await submitDossier(db, owner, input)).toMatchObject({ itemCount: 1 });
    expect((await readItem(FIRST)).status).toBe("needs_supplement");
  });

  it("bấm hai lần chỉ tạo một lần gửi", async () => {
    const results = await Promise.allSettled([resend({ [FIRST]: "2" }), resend({ [FIRST]: "2" })]);
    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await countSendings()).toBe(2);
  });
});

describe.skipIf(!adminUrl)("từ chối gửi lại thì không lưu gì", () => {
  beforeEach(() => returnItem(FIRST));

  it("chưa bổ sung mục nào", async () => {
    await expect(resend({ [FIRST]: "3" })).rejects.toThrow("Chưa bổ sung mục nào");
    expect(await countSendings()).toBe(1);
  });

  it.each([
    ["chưa xác nhận Ban Chấp hành", { [FIRST]: "3" }, { boardConfirmed: false }, /xác nhận Ban Chấp hành/],
    ["chưa nhập điểm", { [FIRST]: "" }, {}, "Điều kiện 1.1: Chưa nhập điểm."],
    ["điểm vượt trần", { [FIRST]: "4" }, {}, "Điều kiện 1.1: Vượt điểm tối đa là 3."],
    ["điểm lẻ", { [FIRST]: "1.5" }, {}, /Điểm phải là số nguyên/],
    ["điểm đang lưu khác lúc mở màn", { [FIRST]: "1" }, { openedScores: { [FIRST]: "2" } }, /^Điều kiện 1.1: nơi khác vừa lưu 3 điểm/],
    ["link khác lúc mở màn", { [FIRST]: "1" }, { openedDeclarations: { [FIRST]: "ban-cu" } }, /^Điều kiện 1.1: nơi khác vừa sửa phần kê khai/],
  ])("%s", async (_case, scores, options, reason) => {
    await declare(FIRST, "da-sua");
    await expect(resend(scores, options)).rejects.toThrow(reason);
    expect(await countSendings()).toBe(1);
    expect(await readItem(FIRST)).toMatchObject({ status: "needs_supplement", entry: { selfScore: 3 } });
  });

  it("đã sửa nhưng hết hạn bổ sung", async () => {
    await declare(FIRST, "da-sua");
    await db.orm.public.Feedback.where({ entryId: (await findEntry(FIRST)).id }).updateAll({ supplementDeadline: PAST });
    await expect(resend({ [FIRST]: "3" })).rejects.toThrow("Đã hết hạn bổ sung nên không gửi lại được.");
    expect(await countSendings()).toBe(1);
  });
});

describe.skipIf(!adminUrl)("đọc phản hồi và các lần gửi", () => {
  it("có mọi lần trả lại kèm đúng bản Đoàn trường đã xem, và mọi lần gửi kể cả đã rút", async () => {
    await returnItem(FIRST);
    await declare(FIRST, "da-sua");
    await resend({ [FIRST]: "2" });
    await returnItem(FIRST);
    const { DossierSubmission } = db.orm.public;
    await DossierSubmission.where({ dossierId: year.dossiers.cntt.id, round: 1 }).updateFirst({
      withdrawnAt: new Date(), withdrawnById: owner.accountId, withdrawalReason: "Sửa minh chứng",
    });

    const { reviews, sendings } = await read();
    expect([...reviews.keys()]).toEqual([FIRST]);
    const { feedbacks, sentAt } = reviews.get(FIRST)!;
    expect(feedbacks).toMatchObject([
      { content: "Thiếu ảnh", supplementDeadline: FUTURE, reviewedEntry: { links: [{ url: "https://drive.google.com/lan-dau" }] } },
      { reviewedEntry: { links: [{ url: "https://drive.google.com/da-sua" }], selfScore: 2 } },
    ]);
    expect(sendings).toEqual([
      { round: 1, submittedAt: expect.any(Date), withdrawnAt: expect.any(Date) }, { round: 2, submittedAt: sentAt },
    ]);
  });

  it("đơn vị khác không thấy gì", async () => {
    await returnItem(FIRST);
    expect(await readDossierContents(db, "lcd-dien")).toMatchObject({ reviews: new Map(), sendings: [] });
  });
});
