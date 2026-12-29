import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { validateScoringParams } from "@/modules/scoring";

import {
  createAccounts,
  createTestDatabase,
  createYear,
  entryInput,
  newItem,
  PARAMS,
  points,
  rankingInput,
  type Database,
  type Year,
} from "./test-database";

/** Chỉ chạy khi có TEST_DATABASE_URL (xem README). */
const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;

let db: Database;
let dropDatabase: (() => Promise<void>) | undefined;
let schoolUnionId: string;
let year2026: Year;
let year2027: Year;

beforeAll(async () => {
  if (!adminUrl) return;
  ({ db, drop: dropDatabase } = await createTestDatabase(adminUrl));
  schoolUnionId = await createAccounts(db);
  year2026 = await createYear(db, 2026);
  year2027 = await createYear(db, 2027);
}, SETUP_TIMEOUT_MS);

afterAll(() => dropDatabase?.(), SETUP_TIMEOUT_MS);

describe.skipIf(!adminUrl)("lưu và đọc lại", () => {
  it("đọc lại tham số của cả 11 kiểu chấm vẫn đúng định dạng", async () => {
    const items = await db.orm.public.ScoringItem.where({ criteriaSetId: year2026.criteriaSet.id })
      .orderBy((item) => item.position.asc())
      .all();

    expect(items.map((item) => validateScoringParams(item.scoringParams))).toEqual(
      PARAMS.map((data) => ({ valid: true, data })),
    );
  });

  it("giữ riêng bộ tiêu chí, điểm và xếp loại của một LCĐ qua hai năm học", async () => {
    const orm = db.orm.public;
    for (const [year, score] of [[year2026, 3], [year2027, 2]] as const) {
      await orm.DossierEntry.create({
        dossierId: year.dossiers.cntt.id,
        periodId: year.period.id,
        itemId: year.items[0].id,
        status: "scored",
        officialScore: points(score),
        scoredById: schoolUnionId,
        scoredAt: new Date(),
      });
      await orm.RankingResult.create(rankingInput(year, { criteriaScore: points(80 + score), totalScore: points(90 + score) }));
    }

    const dossiers = await orm.Dossier.where({ unitId: "lcd-cntt" })
      .include("period")
      .include("entries")
      .include("rankingResult", (result) => result.include("awardTitle"))
      .all();
    const history = dossiers
      .map(({ period, entries, rankingResult }) => ({
        schoolYear: period.schoolYear,
        entryScores: entries.map((entry) => entry.officialScore?.toNumber()),
        total: rankingResult?.totalScore.toNumber(),
        title: rankingResult?.awardTitle.name,
      }))
      .sort((a, b) => a.schoolYear.localeCompare(b.schoolYear));

    expect(history).toEqual([
      { schoolYear: "2026-2027", entryScores: [3], total: 93, title: "Tiên tiến" },
      { schoolYear: "2027-2028", entryScores: [2], total: 92, title: "Tiên tiến" },
    ]);
  });
});

describe.skipIf(!adminUrl)("lịch sử", () => {
  it("lưu lại link của mọi lần nộp khi LCĐ bổ sung", async () => {
    const orm = db.orm.public;
    const entry = await orm.DossierEntry.create(entryInput(year2026, "dien", 1));
    const rounds = [["https://drive.google.com/file/d/a"], ["https://drive.google.com/file/d/a", "https://drive.google.com/file/d/b"]];
    for (const [index, urls] of rounds.entries()) {
      const round = index + 1;
      const sent = await orm.DossierSubmission.create({
        dossierId: entry.dossierId, round, boardConfirmed: true, submittedById: schoolUnionId,
      });
      const submission = await orm.EntrySubmission.create({
        entryId: entry.id, dossierId: entry.dossierId, round, dossierSubmissionId: sent.id, selfScore: points(5),
      });
      for (const url of urls) {
        await orm.EvidenceLink.create({ entrySubmissionId: submission.id, url, addedById: schoolUnionId });
      }
    }

    const submissions = await orm.EntrySubmission.where({ entryId: entry.id })
      .orderBy((submission) => submission.round.asc())
      .include("links")
      .all();

    expect(submissions.map(({ links }) => links.map(({ url }) => url).sort())).toEqual(rounds);
  });

  it("nhật ký thêm được nhưng không sửa, xóa được", async () => {
    const log = await db.orm.public.AuditLog.create({
      actorId: schoolUnionId,
      action: "entry.score",
      entityType: "DossierEntry",
      entityId: "1",
      oldValue: { officialScore: 3 },
      newValue: { officialScore: 2 },
      reason: "Thiếu báo cáo tổng kết",
    });

    await expect(db.orm.public.AuditLog.where({ id: log.id }).updateFirst({ reason: "khác" })).rejects.toThrow(/chỉ được thêm/);
    await expect(db.orm.public.AuditLog.where({ id: log.id }).deleteFirst()).rejects.toThrow(/chỉ được thêm/);
    expect(await db.orm.public.AuditLog.where({ id: log.id }).first()).toMatchObject({ reason: "Thiếu báo cáo tổng kết" });
  });
});

async function createDraft(itemIndex: number, round = 1) {
  const orm = db.orm.public;
  const input = entryInput(year2026, "dien", itemIndex);
  const entry =
    (await orm.DossierEntry.where({ dossierId: input.dossierId, itemId: input.itemId }).first()) ??
    (await orm.DossierEntry.create(input));
  return orm.EntrySubmission.create({ entryId: entry.id, dossierId: entry.dossierId, round });
}

async function createTwoDrafts() {
  await createDraft(4);
  return createDraft(4, 2);
}

async function attachForeignActivity() {
  const orm = db.orm.public;
  const draft = await createDraft(5);
  const activity = await orm.Activity.create({
    dossierId: year2026.dossiers.cntt.id, name: "Lễ thắp nến tri ân", heldOn: "2027-07-25",
  });
  return orm.EntrySubmissionActivity.create({
    entrySubmissionId: draft.id, activityId: activity.id, dossierId: draft.dossierId,
  });
}

const refusals: [string, RegExp, () => Promise<unknown>][] = [
  ["tài khoản Đoàn trường thứ hai", /account_single_school_union/, () =>
    db.orm.public.Account.create({ username: "doantruong2", passwordHash: "x", role: "doan-truong" })],
  ["tài khoản thứ hai của một LCĐ", /Account_unitId_key/, () =>
    db.orm.public.Account.create({ username: "cntt2", passwordHash: "x", role: "lcd", unitId: "lcd-cntt" })],
  ["tài khoản LCĐ không gắn LCĐ nào", /account_role_unit/, () =>
    db.orm.public.Account.create({ username: "lcd", passwordHash: "x", role: "lcd" })],
  ["hai kỳ cả năm trong một năm học", /EvaluationPeriod_schoolYear_term_key/, () => createYear(db, 2026)],
  ["trùng số phiên bản bộ tiêu chí", /CriteriaSet_periodId_version_key/, () =>
    db.orm.public.CriteriaSet.create({ periodId: year2026.period.id, version: 1, bonusCap: points(168) })],
  ["điểm tối đa lệch với tham số chấm", /scoring_item_max_points/, () =>
    db.orm.public.ScoringItem.create({ ...newItem(year2026), maxPoints: points(99) })],
  ["điều kiện không thuộc nội dung nào", /scoring_item_section/, () =>
    db.orm.public.ScoringItem.create({ ...newItem(year2026), sectionId: null })],
  ["điều kiện gắn vào nội dung của năm khác", /ScoringItem_sectionId_criteriaSetId_fkey/, () =>
    db.orm.public.ScoringItem.create({ ...newItem(year2026), sectionId: year2027.section.id })],
  ["hồ sơ năm này dùng điều kiện năm khác", /DossierEntry_itemId_periodId_fkey/, () =>
    db.orm.public.DossierEntry.create({ ...entryInput(year2026, "dien", 2), itemId: year2027.items[2].id })],
  ["điểm chính thức âm", /dossier_entry_score/, () =>
    db.orm.public.DossierEntry.create({
      ...entryInput(year2026, "dien", 3), officialScore: points(-1), scoredById: schoolUnionId, scoredAt: new Date(),
    })],
  ["điểm chính thức không rõ ai chấm", /dossier_entry_score_complete/, () =>
    db.orm.public.DossierEntry.create({ ...entryInput(year2026, "dien", 3), officialScore: points(1) })],
  ["đã chấm mà chưa có điểm", /dossier_entry_scored_has_score/, () =>
    db.orm.public.DossierEntry.create({ ...entryInput(year2026, "dien", 3), status: "scored" })],
  ["gửi hồ sơ khi BCH chưa họp xét", /dossier_submission_board_confirmed/, () =>
    db.orm.public.DossierSubmission.create({
      dossierId: year2026.dossiers.cntt.id, round: 1, boardConfirmed: false, submittedById: schoolUnionId,
    })],
  ["hoạt động của LCĐ này gắn vào hồ sơ LCĐ khác", /EntrySubmissionActivity_activityId_dossierId_fkey/, () => attachForeignActivity()],
  ["hai bản đang soạn cho một điều kiện", /entry_submission_single_draft/, () => createTwoDrafts()],
  ["tổng điểm không khớp các phần", /ranking_result_total/, () =>
    db.orm.public.RankingResult.create({ ...rankingInput(year2026, { totalScore: points(1) }), dossierId: year2026.dossiers.dien.id })],
  ["nhật ký không có lý do", /audit_log_reason/, () =>
    db.orm.public.AuditLog.create({
      actorId: schoolUnionId, action: "entry.score", entityType: "DossierEntry", entityId: "1", reason: " ",
    })],
];

describe.skipIf(!adminUrl)("ràng buộc của CSDL", () => {
  it.each(refusals)("từ chối: %s", async (_name, constraint, write) => {
    await expect(write()).rejects.toThrow(constraint);
  });
});
