import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { validateScoringParams, type ScoringParams } from "@/modules/scoring";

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

  it("giữ nguyên điểm lẻ mà module scoring chấp nhận", async () => {
    const params: ScoringParams = { type: "PASS_FAIL", points: 1.125 };
    const item = await db.orm.public.ScoringItem.create({ ...newItem(year2027, params), code: "LE", position: 99 });

    expect(validateScoringParams(params).valid).toBe(true);
    expect(item.maxPoints?.toNumber()).toBe(1.125);
    expect(item.scoringParams).toEqual(params);
  });

  it("giữ cách làm tròn số suất và thứ tự phân xử đồng điểm", async () => {
    const title = await db.orm.public.AwardTitle.where({ criteriaSetId: year2026.criteriaSet.id, code: "excellent" }).first();

    expect(title?.quotaPercent?.toNumber()).toBe(20);
    expect(title).toMatchObject({ quotaRounding: "down", tieBreakers: ["criteria_score", "council"] });
  });
});

describe.skipIf(!adminUrl)("lịch sử theo năm học", () => {
  it("giữ riêng bộ tiêu chí, điểm và xếp loại của một LCĐ qua hai năm học", async () => {
    const orm = db.orm.public;
    for (const [year, score] of [[year2026, 3], [year2027, 2]] as const) {
      await orm.DossierEntry.create({
        dossierId: year.dossiers.cntt.id,
        criteriaSetId: year.criteriaSet.id,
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

describe.skipIf(!adminUrl)("lịch sử nộp và chấm", () => {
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
        await orm.EvidenceLink.create({
          entrySubmissionId: submission.id, evidenceNames: ["summary_report"], url, addedById: schoolUnionId,
        });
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

describe.skipIf(!adminUrl)("link minh chứng và rút hồ sơ", () => {
  it("một link giữ đủ các loại minh chứng LCĐ đánh dấu, kể cả khi chưa đánh dấu loại nào", async () => {
    const orm = db.orm.public;
    const { id: entrySubmissionId } = await createDraft(8);
    for (const evidenceNames of [["approved_plan", "summary_report"], []]) {
      const url = `https://drive.google.com/drive/folders/${evidenceNames.length}`;
      await orm.EvidenceLink.create({ entrySubmissionId, evidenceNames, url, addedById: schoolUnionId });

      expect(await orm.EvidenceLink.where({ entrySubmissionId, url }).first()).toMatchObject({ evidenceNames });
    }
  });

  it("rút hồ sơ thì giữ nguyên lần gửi cũ, ghi rõ ai rút, lúc nào, lý do, và vẫn gửi lại được", async () => {
    const orm = db.orm.public;
    const withdrawal = {
      withdrawnAt: new Date("2027-08-01T02:00:00Z"), withdrawnById: schoolUnionId, withdrawalReason: "Dán nhầm link",
    };
    const oldUrl = "https://drive.google.com/file/d/cu";
    const newUrl = "https://drive.google.com/file/d/moi";

    const first = await sendWithLink(1, 20, oldUrl);
    await orm.DossierSubmission.where({ id: first.dossierSubmissionId }).updateFirst(withdrawal);
    await sendWithLink(2, 21, newUrl);

    const submissions = await orm.EntrySubmission.where({ entryId: first.entryId })
      .orderBy((submission) => submission.round.asc())
      .include("links")
      .include("dossierSubmission", (sent) => sent.include("submittedBy").include("withdrawnBy"))
      .all();
    expect(submissions).toMatchObject([
      {
        round: 1,
        links: [{ url: oldUrl }],
        dossierSubmission: { ...withdrawal, submittedBy: { username: "doantruong" }, withdrawnBy: { username: "doantruong" } },
      },
      { round: 2, links: [{ url: newUrl }], dossierSubmission: { withdrawnAt: null, withdrawnBy: null, withdrawalReason: null } },
    ]);
  });
});

function createSubmission(round: number, unit: "cntt" | "dien" = "cntt") {
  return db.orm.public.DossierSubmission.create({
    dossierId: year2026.dossiers[unit].id, round, boardConfirmed: true, submittedById: schoolUnionId,
  });
}

/** Soạn một điều kiện có link rồi gửi lên Đoàn trường. */
async function sendWithLink(entryRound: number, submissionRound: number, url: string) {
  const orm = db.orm.public;
  const { id, entryId } = await createDraft(9, entryRound);
  await orm.EvidenceLink.create({ entrySubmissionId: id, evidenceNames: ["summary_report"], url, addedById: schoolUnionId });
  const { id: dossierSubmissionId } = await createSubmission(submissionRound, "dien");
  await orm.EntrySubmission.where({ id }).updateFirst({ dossierSubmissionId });
  return { entryId, dossierSubmissionId };
}

async function withdrawWith(round: number, withdrawalReason?: string) {
  const { id } = await createSubmission(round);
  return db.orm.public.DossierSubmission.where({ id }).updateFirst({
    withdrawnAt: new Date(), withdrawnById: schoolUnionId, withdrawalReason,
  });
}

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

async function mixCriteriaVersions() {
  const orm = db.orm.public;
  const version2 = await orm.CriteriaSet.create({ periodId: year2026.period.id, version: 2, bonusCap: points(168) });
  const criterion = await orm.Criterion.create({ criteriaSetId: version2.id, code: "TC1", position: 1, title: "Công tác giáo dục" });
  const section = await orm.CriterionSection.create({
    criteriaSetId: version2.id, criterionId: criterion.id, code: "TC1.ND1", position: 1, title: "Học tập và làm theo Bác",
  });
  const item = await orm.ScoringItem.create({ ...newItem(year2026), criteriaSetId: version2.id, sectionId: section.id });
  return orm.DossierEntry.create({ ...entryInput(year2026, "dien", 6), itemId: item.id });
}

async function sendEntryTwice() {
  const orm = db.orm.public;
  const { id, entryId, dossierId } = await createDraft(7);
  const sent = await orm.DossierSubmission.create({
    dossierId, round: 9, boardConfirmed: true, submittedById: schoolUnionId,
  });
  await orm.EntrySubmission.where({ id }).updateFirst({ dossierSubmissionId: sent.id });
  return orm.EntrySubmission.create({ entryId, dossierId, round: 2, dossierSubmissionId: sent.id });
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
  ["hồ sơ năm này dùng điều kiện năm khác", /DossierEntry_itemId_criteriaSetId_fkey/, () =>
    db.orm.public.DossierEntry.create({ ...entryInput(year2026, "dien", 2), itemId: year2027.items[2].id })],
  ["hồ sơ trộn hai phiên bản bộ tiêu chí trong cùng kỳ", /DossierEntry_itemId_criteriaSetId_fkey/, () => mixCriteriaVersions()],
  ["mở hồ sơ bằng bộ tiêu chí của năm khác", /Dossier_criteriaSetId_periodId_fkey/, () =>
    db.orm.public.Dossier.create({ periodId: year2026.period.id, criteriaSetId: year2027.criteriaSet.id, unitId: "lcd-xaydung" })],
  ["điểm chính thức âm", /dossier_entry_score/, () =>
    db.orm.public.DossierEntry.create({
      ...entryInput(year2026, "dien", 3), officialScore: points(-1), scoredById: schoolUnionId, scoredAt: new Date(),
    })],
  ["điểm chính thức không rõ ai chấm", /dossier_entry_score_complete/, () =>
    db.orm.public.DossierEntry.create({ ...entryInput(year2026, "dien", 3), officialScore: points(1) })],
  ["đã chấm mà chưa có điểm", /dossier_entry_scored_has_score/, () =>
    db.orm.public.DossierEntry.create({ ...entryInput(year2026, "dien", 3), status: "scored" })],
  ["đã khóa mà chưa có điểm", /dossier_entry_scored_has_score/, () =>
    db.orm.public.DossierEntry.create({ ...entryInput(year2026, "dien", 3), status: "locked" })],
  ["có số suất mà không ghi cách làm tròn", /award_title_quota_rounding/, () =>
    db.orm.public.AwardTitle.create({
      criteriaSetId: year2026.criteriaSet.id, code: "x", name: "x", position: 9, quotaPercent: points(20), tieBreakers: [],
    })],
  ["gửi hồ sơ khi BCH chưa họp xét", /dossier_submission_board_confirmed/, () =>
    db.orm.public.DossierSubmission.create({
      dossierId: year2026.dossiers.cntt.id, round: 1, boardConfirmed: false, submittedById: schoolUnionId,
    })],
  ["rút hồ sơ mà không ghi lý do", /dossier_submission_withdrawal_complete/, () => withdrawWith(21)],
  ["rút hồ sơ với lý do để trống", /dossier_submission_withdrawal_reason/, () => withdrawWith(22, " \t\n")],
  ["hoạt động của LCĐ này gắn vào hồ sơ LCĐ khác", /EntrySubmissionActivity_activityId_dossierId_fkey/, () => attachForeignActivity()],
  ["hai bản đang soạn cho một điều kiện", /entry_submission_single_draft/, () => createTwoDrafts()],
  ["một lần gửi chứa hai bản của cùng điều kiện", /EntrySubmission_dossierSubmissionId_entryId_key/, () => sendEntryTwice()],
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
