import "dotenv/config";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  createAccounts,
  createTestDatabase,
  createYear,
  type Database,
  PARAMS,
  points,
  type Year,
} from "@/prisma/test-database";

import type { RankingUnit } from "../board-state";
import { wrapDbHooks } from "../db-test-hooks";
import { publishRanking } from "../publish-ranking";
import { readRankingBoard } from "../ranking-board";
import { reopenRanking } from "../reopen-ranking";
import { type HistoryUnitTimelineRow, readHistoryData } from "./read-history";

const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;
const UNITS: RankingUnit[] = [
  { id: "lcd-cntt", name: "Liên chi đoàn khoa Công nghệ Thông tin" },
  { id: "lcd-dien", name: "Liên chi đoàn khoa Điện" },
];

let db: Database;
let dropDatabase: (() => Promise<void>) | undefined;
let schoolUnionId: string;
let baseYear = 2600;
let year1: Year;
let year1Label: string;
let year2Label: string;

beforeAll(async () => {
  if (!adminUrl) return;
  ({ db, drop: dropDatabase } = await createTestDatabase(adminUrl));
  schoolUnionId = await createAccounts(db);
}, SETUP_TIMEOUT_MS);

afterAll(() => dropDatabase?.(), SETUP_TIMEOUT_MS);

beforeEach(async () => {
  if (!adminUrl) return;
  baseYear += 10;
  year1Label = `${baseYear}-${baseYear + 1}`;
  year2Label = `${baseYear + 1}-${baseYear + 2}`;
  year1 = await setupFirstYear(baseYear);
});

async function setupFirstYear(startYear: number) {
  const created = await createYear(db, startYear);
  await db.orm.public.AwardTitle.create({
    criteriaSetId: created.criteriaSet.id, code: "not_achieved", name: "Chưa đạt danh hiệu", position: 3, tieBreakers: [],
  });
  await db.orm.public.CriteriaSet.where({ id: created.criteriaSet.id })
    .updateFirst({ finalizedAt: new Date(), finalizedById: schoolUnionId });
  const conditions = created.items.filter(({ kind }) => kind === "condition");
  await scoreItems(created.criteriaSet.id, created.dossiers.cntt.id, conditions, (i) => (i === 0 ? 3 : 2));
  await scoreItems(created.criteriaSet.id, created.dossiers.dien.id, conditions, (i) => (i === 0 ? 1 : 0));
  const board = (await readRankingBoard(db, UNITS))!;
  await publishRanking(db, UNITS, { actorId: schoolUnionId, openedVersion: board.version, council: null });
  return created;
}

async function setupSecondYear(startYear: number, publish: boolean) {
  const { period, criteriaSet, c1Item, c2Item, bonusItem, deductionItem } = await createSecondYearSchema(startYear);
  const cntt = await db.orm.public.Dossier.create({ periodId: period.id, criteriaSetId: criteriaSet.id, unitId: "lcd-cntt" });
  const dien = await db.orm.public.Dossier.create({ periodId: period.id, criteriaSetId: criteriaSet.id, unitId: "lcd-dien" });
  await scoreItems(criteriaSet.id, cntt.id, [c1Item, c2Item, bonusItem, deductionItem], (i) => [35, 50, 10, 2][i]);
  await scoreItems(criteriaSet.id, dien.id, [c1Item, c2Item], (i) => [30, 35][i]);
  let publishedAt: Date | null = null;
  if (publish) {
    const board = (await readRankingBoard(db, UNITS))!;
    ({ publishedAt } = await publishRanking(db, UNITS, { actorId: schoolUnionId, openedVersion: board.version, council: null }));
  }
  return { period, criteriaSet, c1Item, c2Item, bonusItem, cntt, dien, publishedAt };
}

async function createSecondYearSchema(startYear: number) {
  const orm = db.orm.public;
  const period = await orm.EvaluationPeriod.create({
    schoolYear: `${startYear}-${startYear + 1}`, term: "full_year", status: "collecting",
    activityStartsOn: `${startYear}-09-01`, activityEndsOn: `${startYear + 1}-07-31`,
    submissionDeadline: new Date(`${startYear + 1}-08-07T16:59:59Z`),
  });
  const criteriaSet = await orm.CriteriaSet.create({
    periodId: period.id, version: 1, bonusCap: points(20), finalizedAt: new Date(), finalizedById: schoolUnionId,
  });
  const tc1 = await orm.Criterion.create({ criteriaSetId: criteriaSet.id, code: "TC1", position: 1, title: "Học tập" });
  const nd1 = await orm.CriterionSection.create({
    criteriaSetId: criteriaSet.id, criterionId: tc1.id, code: "TC1.ND1", position: 1, title: "Nghiên cứu",
  });
  const tc2 = await orm.Criterion.create({ criteriaSetId: criteriaSet.id, code: "TC2", position: 2, title: "Phong trào" });
  const nd2 = await orm.CriterionSection.create({
    criteriaSetId: criteriaSet.id, criterionId: tc2.id, code: "TC2.ND1", position: 1, title: "Hoạt động",
  });
  await orm.AwardTitle.createAndCount([
    { criteriaSetId: criteriaSet.id, code: "good", name: "Hoàn thành tốt", position: 1, minTotalScore: points(75), tieBreakers: [] },
    { criteriaSetId: criteriaSet.id, code: "not_achieved", name: "Chưa đạt danh hiệu", position: 2, tieBreakers: [] },
  ]);
  const c1Item = await orm.ScoringItem.create(makeItem(criteriaSet.id, nd1.id, "condition", "TC1.ND1.1", 1, "Nghiên cứu khoa học", 40));
  const c2Item = await orm.ScoringItem.create(makeItem(criteriaSet.id, nd2.id, "condition", "TC2.ND1.1", 2, "Tình nguyện hè", 60));
  const bonusItem = await orm.ScoringItem.create(makeItem(criteriaSet.id, null, "bonus", "DT1", 3, "Sáng kiến", 20));
  const deductionItem = await orm.ScoringItem.create({
    criteriaSetId: criteriaSet.id, sectionId: null, kind: "deduction", code: "TR1", position: 4,
    title: "Không triệu tập", maxPoints: null, scoringParams: JSON.parse(JSON.stringify(PARAMS[9])),
    dataSource: "mobilization_log", requiresDeclaration: false, requiredEvidence: [], reviewChecks: [], countsActivityOnce: false,
  });
  return { period, criteriaSet, c1Item, c2Item, bonusItem, deductionItem };
}

function makeItem(
  criteriaSetId: string,
  sectionId: string | null,
  kind: "condition" | "bonus",
  code: string,
  position: number,
  title: string,
  maxPoints: number,
) {
  return {
    criteriaSetId, sectionId, kind, code, position, title, maxPoints: points(maxPoints),
    scoringParams: JSON.parse(JSON.stringify({ type: "MANUAL_ENTRY", maxPoints })),
    dataSource: "unit_declaration" as const, requiresDeclaration: true,
    requiredEvidence: [], reviewChecks: [], countsActivityOnce: true,
  };
}

async function scoreItems(
  criteriaSetId: string,
  dossierId: string,
  items: { id: string }[],
  scoreAt: (index: number) => number,
) {
  await db.orm.public.DossierEntry.createAndCount(items.map((item, index) => ({
    dossierId, criteriaSetId, itemId: item.id, status: "scored" as const,
    officialScore: points(scoreAt(index)), scoredById: schoolUnionId, scoredAt: new Date(),
  })));
}

describe.skipIf(!adminUrl)("hai năm học với hai bộ tiêu chí khác nhau", () => {
  it("mỗi năm giữ đúng bộ tiêu chí của năm đó và năm cũ không đổi khi thêm năm mới", async () => {
    const before = await readHistoryData(db, { nam: year1Label, xem: "xep-loai" }, UNITS);
    await setupSecondYear(baseYear + 1, true);

    const oldYear = await readHistoryData(db, { nam: year1Label, xem: "bo-tieu-chi" }, UNITS);
    const newYear = await readHistoryData(db, { nam: year2Label, xem: "bo-tieu-chi" }, UNITS);
    const oldStandings = await readHistoryData(db, { nam: year1Label, xem: "xep-loai" }, UNITS);

    expect(oldYear.criteriaSet?.criteria.map((c) => c.title)).toEqual(["Công tác giáo dục"]);
    expect(oldYear.criteriaSet?.bonusCap.toNumber()).toBe(168);
    expect(newYear.criteriaSet?.criteria.map((c) => [c.title, c.maxPoints.toNumber()])).toEqual([
      ["Học tập", 40], ["Phong trào", 60],
    ]);
    expect(newYear.criteriaSet?.bonusCap.toNumber()).toBe(20);
    expect(oldStandings.yearScores.published).toBe(true);
    expect(before.yearScores.published).toBe(true);
    if (oldStandings.yearScores.published && before.yearScores.published) {
      expect(oldStandings.yearScores.standings.map((r) => [r.unitId, r.totalScore.toNumber(), r.rank]))
        .toEqual(before.yearScores.standings.map((r) => [r.unitId, r.totalScore.toNumber(), r.rank]));
    }
  });

  it("bảng xếp loại đọc nguyên từ RankingResult đã lưu, không tính lại khi điểm mục bị đổi trực tiếp", async () => {
    const firstCondition = year1.items.find(({ kind }) => kind === "condition")!;
    await db.orm.public.DossierEntry.where({ dossierId: year1.dossiers.dien.id, itemId: firstCondition.id })
      .updateFirst({ officialScore: points(150) });

    const data = await readHistoryData(db, { nam: year1Label, xem: "xep-loai" }, UNITS);
    expect(data.yearScores.published).toBe(true);
    if (data.yearScores.published) {
      expect(data.yearScores.standings.map((r) => [r.unitId, r.rank, r.totalScore.toNumber()])).toEqual([
        ["lcd-cntt", 1, 21], ["lcd-dien", 2, 1],
      ]);
    }
  });
});

describe.skipIf(!adminUrl)("điểm theo tiêu chí, chi tiết đơn vị và mặc định tham số", () => {
  it("hiển thị đúng cột tiêu chí, thưởng, trừ, tổng và chi tiết điều kiện của đơn vị", async () => {
    await setupSecondYear(baseYear + 1, true);
    const data = await readHistoryData(db, { nam: year2Label, xem: "diem", "chi-tiet": "lcd-cntt" }, UNITS);

    expect(data.detailUnitId).toBe("lcd-cntt");
    expect(data.yearScores.published).toBe(true);
    if (data.yearScores.published) {
      expect(data.yearScores.matrix?.columns.map((c) => [c.code, c.maxPoints.toNumber()])).toEqual([
        ["TC1", 40], ["TC2", 60],
      ]);
      expect(data.yearScores.matrix?.rows.map((r) => ({
        unitId: r.unitId, tc1: r.criterionScores.TC1.toNumber(), tc2: r.criterionScores.TC2.toNumber(),
        bonus: r.bonusScore.toNumber(), deduction: r.deductionScore.toNumber(), total: r.totalScore.toNumber(),
      }))).toEqual([
        { unitId: "lcd-cntt", tc1: 35, tc2: 50, bonus: 10, deduction: 2, total: 93 },
        { unitId: "lcd-dien", tc1: 30, tc2: 35, bonus: 0, deduction: 0, total: 65 },
      ]);
      expect(data.yearScores.unitDetail?.unit.id).toBe("lcd-cntt");
      expect(data.yearScores.unitDetail?.criteria.map((c) => c.title)).toEqual(["Học tập", "Phong trào"]);
    }
  });

  it("tham số lạ thì về năm mới nhất, thẻ xếp loại và bỏ chi tiết đơn vị không hợp lệ", async () => {
    await setupSecondYear(baseYear + 1, true);
    const data = await readHistoryData(db, { nam: "2099-2100", xem: "khac", "don-vi": "lcd-la", "chi-tiet": "lcd-la" }, UNITS);

    expect(data.selectedPeriod?.schoolYear).toBe(year2Label);
    expect(data.tab).toBe("xep-loai");
    expect(data.selectedUnitId).toBe("lcd-cntt");
    expect(data.detailUnitId).toBeNull();
  });
});

function findTimelineRow(timeline: readonly HistoryUnitTimelineRow[], schoolYear: string) {
  return timeline.find((row) => row.schoolYear === schoolYear)!;
}

describe.skipIf(!adminUrl)("năm chưa công bố và đang mở lại", () => {
  it("năm chưa công bố không lộ điểm ở thẻ xếp loại và thẻ điểm, nhưng vẫn xem được bộ tiêu chí", async () => {
    await setupSecondYear(baseYear + 1, false);
    const standings = await readHistoryData(db, { nam: year2Label, xem: "xep-loai" }, UNITS);
    const matrix = await readHistoryData(db, { nam: year2Label, xem: "diem", "chi-tiet": "lcd-cntt" }, UNITS);
    const criteria = await readHistoryData(db, { nam: year2Label, xem: "bo-tieu-chi" }, UNITS);

    expect(standings.yearScores).toEqual({ published: false });
    expect(Object.keys(standings.yearScores)).toEqual(["published"]);
    expect(matrix.yearScores).toEqual({ published: false });
    expect(matrix.detailUnitId).toBeNull();
    expect(criteria.criteriaSet?.criteria.map((c) => c.title)).toEqual(["Học tập", "Phong trào"]);
  });

  it("năm đã công bố rồi mở lại thì ẩn điểm ở cả bảng năm đó và dòng thời gian đơn vị", async () => {
    const year2 = await setupSecondYear(baseYear + 1, true);
    await db.orm.public.EvaluationPeriod.where({ id: year2.period.id })
      .updateFirst({ publishedAt: null, status: "reviewing" });

    const data = await readHistoryData(db, { nam: year2Label, xem: "diem", "chi-tiet": "lcd-cntt", "don-vi": "lcd-cntt" }, UNITS);
    const row2 = findTimelineRow(data.timeline, year2Label);
    expect(data.yearScores).toEqual({ published: false });
    expect(data.criteriaSet?.criteria.map((c) => c.title)).toEqual(["Học tập", "Phong trào"]);
    expect(row2).toEqual({ schoolYear: year2Label, published: false });
    expect(Object.keys(row2).sort()).toEqual(["published", "schoolYear"]);
  });

  it("năm đã công bố mà thiếu bộ tiêu chí thì ném lỗi nêu năm học", async () => {
    const emptyYear = baseYear + 5;
    const emptyLabel = `${emptyYear}-${emptyYear + 1}`;
    await db.orm.public.EvaluationPeriod.create({
      schoolYear: emptyLabel, term: "full_year", status: "locked",
      activityStartsOn: `${emptyYear}-09-01`, activityEndsOn: `${emptyYear + 1}-07-31`,
      submissionDeadline: new Date(`${emptyYear + 1}-08-07T16:59:59Z`), publishedAt: new Date(),
    });
    await expect(readHistoryData(db, { nam: emptyLabel, xem: "xep-loai" }, UNITS))
      .rejects.toThrow(new RegExp(`${emptyYear}–${emptyYear + 1}.*thiếu bộ tiêu chí`));
  });
});

const reopenPeriod = (periodId: string, publishedAt: Date, reason: string) =>
  reopenRanking(db, { actorId: schoolUnionId, periodId, publishedAt: publishedAt.toISOString(), reason });

describe.skipIf(!adminUrl)("mở lại đồng thời trong lúc đọc", () => {
  it("mở lại ngay sau lần đọc kỳ đầu thì yearScores và timeline đều trả chưa công bố", async () => {
    const year2 = await setupSecondYear(baseYear + 1, true);
    const wrappedDb = wrapDbHooks(db, [
      { model: "EvaluationPeriod", method: "all", timing: "after", run: () => reopenPeriod(year2.period.id, year2.publishedAt!, "Mở lại giữa lúc đọc") },
    ]);
    const data = await readHistoryData(wrappedDb, { nam: year2Label, xem: "diem", "chi-tiet": "lcd-cntt", "don-vi": "lcd-cntt" }, UNITS);
    const row2 = findTimelineRow(data.timeline, year2Label);
    expect(data.yearScores).toEqual({ published: false });
    expect(Object.keys(data.yearScores)).toEqual(["published"]);
    expect(data.detailUnitId).toBeNull();
    expect(row2).toEqual({ schoolYear: year2Label, published: false });
    expect(Object.keys(row2).sort()).toEqual(["published", "schoolYear"]);
    expect(findTimelineRow(data.timeline, year1Label)).toMatchObject({ schoolYear: year1Label, published: true, hasResult: true });
  });

  it("mở lại và đổi điểm mục trước truy vấn DossierEntry thì trả chưa công bố, không trộn số liệu", async () => {
    const year2 = await setupSecondYear(baseYear + 1, true);
    const wrappedDb = wrapDbHooks(db, [
      {
        model: "DossierEntry", method: "all", timing: "before",
        run: async () => {
          await reopenPeriod(year2.period.id, year2.publishedAt!, "Mở lại để sửa điểm mục");
          await db.orm.public.DossierEntry.where({ dossierId: year2.cntt.id, itemId: year2.c1Item.id })
            .updateFirst({ officialScore: points(1) });
        },
      },
    ]);
    const data = await readHistoryData(wrappedDb, { nam: year2Label, xem: "diem", "chi-tiet": "lcd-cntt", "don-vi": "lcd-cntt" }, UNITS);
    expect(data.yearScores).toEqual({ published: false });
    expect(Object.keys(data.yearScores)).toEqual(["published"]);
    expect(findTimelineRow(data.timeline, year2Label)).toEqual({ schoolYear: year2Label, published: false });
  });
});

describe.skipIf(!adminUrl)("một Liên chi đoàn qua các năm", () => {
  it("hiển thị tổng điểm và xếp loại cho năm đã công bố, Chưa công bố cho năm chưa công bố", async () => {
    await setupSecondYear(baseYear + 1, false);
    const cntt = await readHistoryData(db, { "don-vi": "lcd-cntt" }, UNITS);
    const dien = await readHistoryData(db, { "don-vi": "lcd-dien" }, UNITS);
    const cnttYear1 = findTimelineRow(cntt.timeline, year1Label);
    const cnttYear2 = findTimelineRow(cntt.timeline, year2Label);
    const dienYear1 = findTimelineRow(dien.timeline, year1Label);
    const dienYear2 = findTimelineRow(dien.timeline, year2Label);

    expect(cnttYear1).toMatchObject({
      schoolYear: year1Label, published: true, hasResult: true, rank: 1, awardTitleName: "Chưa đạt danh hiệu",
    });
    expect(cnttYear1.published && cnttYear1.hasResult && cnttYear1.totalScore.toNumber()).toBe(21);
    expect(cnttYear2).toEqual({ schoolYear: year2Label, published: false });

    expect(dienYear1).toMatchObject({ schoolYear: year1Label, published: true, hasResult: true, rank: 2 });
    expect(dienYear1.published && dienYear1.hasResult && dienYear1.totalScore.toNumber()).toBe(1);
    expect(dienYear2).toEqual({ schoolYear: year2Label, published: false });
  });
});
