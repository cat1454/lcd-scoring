import "dotenv/config";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createAccounts, createTestDatabase, createYear, type Database, entryInput, points, type Year } from "@/prisma/test-database";

import { listConditions } from "./completeness";
import { type DossierContents, readDossierContents } from "./dossier-contents";

/** Chỉ chạy khi có TEST_DATABASE_URL (xem README). */
const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;
/** Vị trí trong PARAMS của test-database. */
const PASS_FAIL = 0;
const PARTICIPATION_MODE = 3;
const EMPTY_ENTRY = { links: [], activities: [] };

let db: Database;
let dropDatabase: (() => Promise<void>) | undefined;
let schoolUnionId: string;
/** Mỗi test một năm học riêng, năm sau lớn hơn năm trước nên luôn là năm mới nhất. */
let startYear = 2100;
let year: Year;

beforeAll(async () => {
  if (!adminUrl) return;
  ({ db, drop: dropDatabase } = await createTestDatabase(adminUrl));
  schoolUnionId = await createAccounts(db);
}, SETUP_TIMEOUT_MS);

afterAll(() => dropDatabase?.(), SETUP_TIMEOUT_MS);

beforeEach(async () => {
  if (!adminUrl) return;
  startYear += 1;
  year = await createYear(db, startYear);
});

const finalization = () => ({ finalizedAt: new Date(), finalizedById: schoolUnionId });
const finalize = () => db.orm.public.CriteriaSet.where({ id: year.criteriaSet.id }).updateFirst(finalization());

/** Thêm một phiên bản chỉ có một tiêu chí, tên là số phiên bản. */
async function addVersion(version: number, isFinalized: boolean) {
  const { id } = await db.orm.public.CriteriaSet.create({
    periodId: year.period.id, version, bonusCap: points(version), ...(isFinalized && finalization()),
  });
  await db.orm.public.Criterion.create({ criteriaSetId: id, code: "TC1", position: 1, title: `Phiên bản ${version}` });
}

function addBonus() {
  return db.orm.public.ScoringItem.create({
    criteriaSetId: year.criteriaSet.id, kind: "bonus", code: "DT4", position: 100, title: "Giấy khen",
    maxPoints: points(9), scoringParams: { type: "PASS_FAIL", points: 9 }, dataSource: "unit_declaration",
    requiresDeclaration: true, requiredEvidence: ["certificate"], reviewChecks: [], countsActivityOnce: false,
  });
}

/** Một lần kê khai điều kiện chấm theo hình thức, có link, hoạt động và điểm. */
async function declare(entryId: string, round: number, name: string) {
  const { Account, Activity, EntrySubmission, EntrySubmissionActivity, EvidenceLink } = db.orm.public;
  const dossierId = year.dossiers.cntt.id;
  const account = await Account.where({ username: "lcd-cntt" }).first();
  const dossierSubmission = round === 1
    ? await db.orm.public.DossierSubmission.create({ dossierId, round, boardConfirmed: true, submittedById: account!.id })
    : null;
  const { id: entrySubmissionId } = await EntrySubmission.create({
    entryId, dossierId, round, dossierSubmissionId: dossierSubmission?.id ?? null,
    participationMode: "self_organized", selfScore: points(round),
  });
  await EvidenceLink.create({
    entrySubmissionId, evidenceNames: ["Kế hoạch đã duyệt"], url: `https://drive.google.com/${name}`, addedById: account!.id,
  });
  const activity = await Activity.create({ dossierId, name, heldOn: `${startYear}-10-0${round}`, postUrl: null });
  await EntrySubmissionActivity.create({ entrySubmissionId, activityId: activity.id, dossierId });
  return activity.id;
}

const conditionsOf = (contents: DossierContents | null) => contents!.criteria.flatMap(listConditions);

describe.skipIf(!adminUrl)("chọn phiên bản bộ tiêu chí", () => {
  it("Đoàn trường chưa chốt bản nào thì không có gì để hiện", async () => {
    expect(await readDossierContents(db, "lcd-xaydung")).toBeNull();
  });

  it("chưa có hồ sơ thì lấy bản đã chốt mới nhất, bỏ qua bản chưa chốt", async () => {
    await finalize();
    await addVersion(2, true);
    await addVersion(3, false);

    const contents = await readDossierContents(db, "lcd-xaydung");
    expect(contents).toMatchObject({ criteria: [{ title: "Phiên bản 2" }], bonus: { cap: 2 } });
  });

  it("đã có hồ sơ thì giữ phiên bản của hồ sơ, dù có bản mới hơn", async () => {
    await finalize();
    await addVersion(2, true);

    expect(await readDossierContents(db, "lcd-cntt")).toMatchObject({
      criteria: [{ title: "Công tác giáo dục" }], bonus: { cap: 168 },
    });
  });
});

describe.skipIf(!adminUrl)("nội dung bộ tiêu chí", () => {
  beforeEach(async () => {
    await finalize();
    await addBonus();
  });

  it("giữ thứ tự, tách mục thưởng, bỏ mục trừ", async () => {
    const contents = await readDossierContents(db, "lcd-xaydung");

    expect(contents!.criteria).toMatchObject([{ code: "TC1", number: 1, sections: [{ code: "TC1.ND1", number: 1 }] }]);
    expect(conditionsOf(contents).map(({ number }) => number)).toEqual(
      ["1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "1.7", "1.8", "1.9", "1.11"],
    );
    expect(contents!.bonus.items).toEqual([{
      code: "DT4", kind: "bonus", number: "4", title: "Giấy khen", maxPoints: 9, requiresDeclaration: true,
      requiredEvidence: ["certificate"], countsActivityOnce: false, status: "not_submitted", entry: EMPTY_ENTRY,
    }]);
  });

  it("điều kiện chấm theo hình thức có minh chứng của từng hình thức", async () => {
    const conditions = conditionsOf(await readDossierContents(db, "lcd-xaydung"));
    expect(conditions[PASS_FAIL].modes).toBeUndefined();
    expect(conditions[PARTICIPATION_MODE].modes).toEqual({
      self_organized: { evidence: ["Kế hoạch đã duyệt"] }, joined: { evidence: [] },
    });
  });

  it("có khung ngày và hạn nộp của kỳ", async () => {
    expect((await readDossierContents(db, "lcd-xaydung"))!.period).toEqual({
      schoolYear: `${startYear}-${startYear + 1}`,
      startsOn: `${startYear}-09-01`, endsOn: `${startYear + 1}-07-31`,
      submissionDeadline: new Date(`${startYear + 1}-08-07T16:59:59Z`),
      isPastDeadline: false,
      isPublished: false,
    });
  });

  it("có thời điểm công bố là đã công bố, mở lại thì không còn", async () => {
    const isPublished = async () => (await readDossierContents(db, "lcd-xaydung"))!.period.isPublished;
    const setPublishedAt = (publishedAt: Date | null) =>
      db.orm.public.EvaluationPeriod.where({ id: year.period.id }).updateFirst({ publishedAt });

    await setPublishedAt(new Date());
    expect(await isPublished()).toBe(true);
    await setPublishedAt(null);
    expect(await isPublished()).toBe(false);
  });
});

describe.skipIf(!adminUrl)("phần kê khai", () => {
  let activityId: string;

  beforeEach(async () => {
    await finalize();
    const entry = await db.orm.public.DossierEntry.create(entryInput(year, "cntt", PARTICIPATION_MODE));
    await declare(entry.id, 1, "da-nop");
    activityId = await declare(entry.id, 2, "dang-sua");
  });

  it("lấy lần kê khai mới nhất, điều kiện chưa kê khai thì trống", async () => {
    const conditions = conditionsOf(await readDossierContents(db, "lcd-cntt"));
    expect(conditions[PARTICIPATION_MODE].entry).toEqual({
      participationMode: "self_organized",
      links: [{ evidenceNames: ["Kế hoạch đã duyệt"], url: "https://drive.google.com/dang-sua" }],
      activities: [{ id: activityId, name: "dang-sua", heldOn: `${startYear}-10-02` }],
      selfScore: 2,
    });
    expect(conditions[PASS_FAIL].entry).toEqual(EMPTY_ENTRY);
  });

  it("điểm đã nộp lấy ở lần gửi, không lấy ở bản đang sửa", async () => {
    const contents = await readDossierContents(db, "lcd-cntt");
    expect(contents!.status).toBe("submitted");
    expect(conditionsOf(contents)[PARTICIPATION_MODE]).toMatchObject({ status: "submitted", submittedScore: 1 });
    expect((await readDossierContents(db, "lcd-dien"))!.status).toBe("not_submitted");
  });

  it("nhãn hồ sơ xét cả mục thưởng đã nộp, bỏ qua điểm Đoàn trường tự nhập", async () => {
    const bonus = await addBonus();
    const entry = await db.orm.public.DossierEntry.create({ ...entryInput(year, "cntt", PASS_FAIL), itemId: bonus.id });
    const { DossierSubmission, EntrySubmission, Feedback } = db.orm.public;
    const submission = await DossierSubmission.where({ dossierId: year.dossiers.cntt.id }).first();
    const statusOf = async () => (await readDossierContents(db, "lcd-cntt"))!.status;

    await Feedback.create({ entryId: entry.id, authorId: schoolUnionId, content: "Đã xem" });
    expect(await statusOf()).toBe("submitted");
    await EntrySubmission.create({
      entryId: entry.id, dossierId: year.dossiers.cntt.id, round: 1, dossierSubmissionId: submission!.id, selfScore: points(9),
    });
    expect(await statusOf()).toBe("reviewing");
  });

  it.each(["lcd-dien", "lcd-xaydung"])("%s không đọc được hồ sơ của lcd-cntt", async (unitId) => {
    const conditions = conditionsOf(await readDossierContents(db, unitId));
    expect(conditions.map(({ entry }) => entry)).toEqual(conditions.map(() => EMPTY_ENTRY));
  });
});
