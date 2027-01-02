import "dotenv/config";

import { BigNumber } from "@prisma/orm-postgres/runtime";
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
import { publishRanking } from "../publish-ranking";
import { type RankingDatabase, readRankingBoard } from "../ranking-board";
import { reopenRanking } from "../reopen-ranking";
import { type PublishedUnitResult, readUnitResult } from "./read-unit-result";

const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;
const UNITS: RankingUnit[] = [
  { id: "lcd-cntt", name: "Liên chi đoàn khoa Công nghệ Thông tin" },
  { id: "lcd-dien", name: "Liên chi đoàn khoa Điện" },
  { id: "lcd-xaydung", name: "Liên chi đoàn khoa Xây dựng" },
];
const STANDING_KEYS = [
  "awardTitleCode",
  "awardTitleName",
  "awardTitlePosition",
  "isCurrentUnit",
  "rank",
  "totalScore",
  "unitId",
  "unitName",
];

let db: Database;
let dropDatabase: (() => Promise<void>) | undefined;
let schoolUnionId: string;
let startYear = 2400;
let year: Year;
let conditionItems: Year["items"];
let bonusItems: Year["items"];
let deductionItem: Year["items"][number];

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
  await db.orm.public.AwardTitle.create({
    criteriaSetId: year.criteriaSet.id, code: "not_achieved", name: "Chưa đạt danh hiệu", position: 3, tieBreakers: [],
  });
  bonusItems = await createBonusItems(year.criteriaSet.id);
  conditionItems = year.items.filter(({ kind }) => kind === "condition");
  deductionItem = year.items.find(({ kind }) => kind === "deduction")!;
});

function createBonusItems(criteriaSetId: string) {
  return Promise.all([1, 2].map((index) => db.orm.public.ScoringItem.create({
    criteriaSetId, sectionId: null, kind: "bonus", code: `DT${index}`,
    position: PARAMS.length + index, title: `Thưởng ${index}`, maxPoints: points(10),
    scoringParams: JSON.parse(JSON.stringify(PARAMS[6])), dataSource: "unit_declaration",
    requiresDeclaration: true, requiredEvidence: ["Báo cáo tổng kết"], reviewChecks: [], countsActivityOnce: true,
  })));
}

const finalizeCriteria = () => db.orm.public.CriteriaSet.where({ id: year.criteriaSet.id })
  .updateFirst({ finalizedAt: new Date(), finalizedById: schoolUnionId });

const createDossier = (unitId: string) => db.orm.public.Dossier.create({
  periodId: year.period.id, criteriaSetId: year.criteriaSet.id, unitId,
});

async function scoreConditions(
  dossierId: string,
  items: Year["items"],
  scoreAt: (index: number) => number,
) {
  await db.orm.public.DossierEntry.createAndCount(items.map((item, index) => ({
    dossierId, criteriaSetId: year.criteriaSet.id, itemId: item.id, status: "scored" as const,
    officialScore: points(scoreAt(index)), scoredById: schoolUnionId, scoredAt: new Date(),
  })));
}

async function scoreItem(dossierId: string, itemId: string, score: number) {
  const existing = await db.orm.public.DossierEntry.where({ dossierId, itemId }).first();
  if (existing) {
    return db.orm.public.DossierEntry.where({ id: existing.id }).updateFirst({
      status: "scored", officialScore: points(score), scoredById: schoolUnionId, scoredAt: new Date(),
    });
  }
  return db.orm.public.DossierEntry.create({
    dossierId, criteriaSetId: year.criteriaSet.id, itemId, status: "scored",
    officialScore: points(score), scoredById: schoolUnionId, scoredAt: new Date(),
  });
}

async function publishCurrentYear() {
  const board = (await readRankingBoard(db, UNITS))!;
  return publishRanking(db, UNITS, { actorId: schoolUnionId, openedVersion: board.version, council: null });
}

async function createExtraCriteria() {
  const { Criterion, CriterionSection, ScoringItem } = db.orm.public;
  const tc2 = await Criterion.create({ criteriaSetId: year.criteriaSet.id, code: "TC2", position: 2, title: "Phong trào" });
  const nd2 = await CriterionSection.create({
    criteriaSetId: year.criteriaSet.id, criterionId: tc2.id, code: "TC2.ND1", position: 1, title: "Hoạt động",
  });
  const tc3 = await Criterion.create({ criteriaSetId: year.criteriaSet.id, code: "TC3", position: 3, title: "Hệ thống" });
  const nd3 = await CriterionSection.create({
    criteriaSetId: year.criteriaSet.id, criterionId: tc3.id, code: "TC3.ND1", position: 1, title: "Tự chấm",
  });
  const base = {
    criteriaSetId: year.criteriaSet.id, kind: "condition" as const, maxPoints: points(5),
    scoringParams: JSON.parse(JSON.stringify(PARAMS[1])), dataSource: "unit_declaration" as const,
    requiredEvidence: [], reviewChecks: [], countsActivityOnce: true,
  };
  const extra = [
    await ScoringItem.create({ ...base, sectionId: nd2.id, code: "TC2.ND1.1", position: 20, title: "Mục tự khai", requiresDeclaration: true }),
    await ScoringItem.create({ ...base, sectionId: nd2.id, code: "TC2.ND1.2", position: 21, title: "Mục đoàn trường 2", requiresDeclaration: false }),
    await ScoringItem.create({ ...base, sectionId: nd3.id, code: "TC3.ND1.1", position: 22, title: "Mục đoàn trường 3", requiresDeclaration: false }),
  ];
  return extra;
}

async function addMultiRoundSubmissions(dossierId: string, itemId: string) {
  const { DossierEntry, DossierSubmission, EntrySubmission } = db.orm.public;
  const entry = (await DossierEntry.where({ dossierId, itemId }).first())!;
  const rounds = [
    { round: 1, selfScore: 2, withdrawn: false },
    { round: 2, selfScore: 4, withdrawn: false },
    { round: 3, selfScore: 1, withdrawn: true },
  ];
  for (const item of rounds) {
    const sending = await DossierSubmission.create({
      dossierId, round: item.round, boardConfirmed: true, submittedById: schoolUnionId,
      ...(item.withdrawn ? { withdrawnAt: new Date(), withdrawnById: schoolUnionId, withdrawalReason: "Rút bản sai" } : {}),
    });
    await EntrySubmission.create({
      entryId: entry.id, dossierId, round: item.round, dossierSubmissionId: sending.id, selfScore: points(item.selfScore),
    });
  }
  await EntrySubmission.create({ entryId: entry.id, dossierId, round: 4, dossierSubmissionId: null, selfScore: points(3) });
}

async function submitBonusScore(dossierId: string, itemId: string, round: number, selfScore: number) {
  const { DossierEntry, DossierSubmission, EntrySubmission } = db.orm.public;
  const entry = await DossierEntry.create({
    dossierId, criteriaSetId: year.criteriaSet.id, itemId, status: "submitted",
  });
  const sending = await DossierSubmission.create({
    dossierId, round, boardConfirmed: true, submittedById: schoolUnionId,
  });
  await EntrySubmission.create({
    entryId: entry.id, dossierId, round: 1, dossierSubmissionId: sending.id, selfScore: points(selfScore),
  });
}

const sumBig = (values: readonly BigNumber[]) => values.reduce((sum, value) => sum.plus(value), new BigNumber(0));

async function setupThreeScored(items = conditionItems) {
  await finalizeCriteria();
  const xaydung = await createDossier("lcd-xaydung");
  await scoreConditions(year.dossiers.cntt.id, items, (index) => (index === 0 ? 3 : 2));
  await scoreConditions(year.dossiers.dien.id, items, (index) => (index === 0 ? 1 : 0));
  await scoreConditions(xaydung.id, items, () => 0);
  return { xaydung };
}

type HookTiming = "before" | "after";

interface ModelHook {
  model: "EvaluationPeriod" | "RankingResult" | "DossierEntry";
  method: "first" | "all";
  timing: HookTiming;
  run: () => void | Promise<void>;
}

function wrapModelQuery<T extends object>(query: T, hooks: readonly ModelHook[]): T {
  const fired = new Set<ModelHook>();
  const runHooks = async (method: string, timing: HookTiming) => {
    for (const hook of hooks) {
      if (hook.method === method && hook.timing === timing && !fired.has(hook)) {
        fired.add(hook);
        await hook.run();
      }
    }
  };
  const wrap = <U extends object>(target: U): U =>
    new Proxy(target, {
      get(current, prop) {
        const value = Reflect.get(current, prop, current);
        if (typeof value !== "function") return value;
        if (prop === "first" || prop === "all") {
          return async (...args: unknown[]) => {
            await runHooks(prop, "before");
            const result = await Reflect.apply(value, current, args);
            await runHooks(prop, "after");
            return result;
          };
        }
        return (...args: unknown[]) => {
          const next = Reflect.apply(value, current, args);
          return next && typeof next === "object" && typeof next.then !== "function" ? wrap(next) : next;
        };
      },
    });
  return wrap(query);
}

function wrapDbHooks(baseDb: Database, hooks: readonly ModelHook[]): RankingDatabase {
  const byModel = new Map<string, object>();
  const publicModels = new Proxy(baseDb.orm.public, {
    get(target, prop) {
      const value = Reflect.get(target, prop, target);
      if (typeof prop !== "string" || !value || typeof value !== "object") return value;
      const modelHooks = hooks.filter((hook) => hook.model === prop);
      if (modelHooks.length === 0) return value;
      if (!byModel.has(prop)) byModel.set(prop, wrapModelQuery(value, modelHooks));
      return byModel.get(prop);
    },
  });
  const orm = new Proxy(baseDb.orm, {
    get(target, prop) {
      return prop === "public" ? publicModels : Reflect.get(target, prop, target);
    },
  });
  return { orm } as RankingDatabase;
}

const reopenCurrentYear = (publishedAt: Date, reason: string) =>
  reopenRanking(db, {
    actorId: schoolUnionId,
    periodId: year.period.id,
    publishedAt: publishedAt.toISOString(),
    reason,
  });

describe.skipIf(!adminUrl)("chưa công bố và đang mở lại", () => {
  it("chưa công bố thì dù đã chấm hết vẫn chỉ trả năm học và trạng thái chưa công bố", async () => {
    await setupThreeScored();
    const result = await readUnitResult(db, "lcd-cntt", UNITS);
    expect(result).toEqual({ published: false, schoolYear: `${startYear}-${startYear + 1}` });
    expect(Object.keys(result).sort()).toEqual(["published", "schoolYear"]);
  });

  it("đang mở lại sau khi công bố thì không lộ điểm, hạng hay xếp loại", async () => {
    await setupThreeScored();
    await publishCurrentYear();
    expect((await readUnitResult(db, "lcd-cntt", UNITS)).published).toBe(true);

    await db.orm.public.EvaluationPeriod.where({ id: year.period.id })
      .updateFirst({ publishedAt: null, status: "reviewing" });
    const reopened = await readUnitResult(db, "lcd-cntt", UNITS);
    expect(reopened).toEqual({ published: false, schoolYear: `${startYear}-${startYear + 1}` });
    expect(Object.keys(reopened).sort()).toEqual(["published", "schoolYear"]);
  });
});

describe.skipIf(!adminUrl)("mở lại đồng thời trong lúc đọc", () => {
  it("bị mở lại và xóa RankingResult ngay sau lần đọc kỳ đầu tiên thì vẫn trả chưa công bố", async () => {
    await setupThreeScored();
    const { publishedAt } = await publishCurrentYear();
    const wrappedDb = wrapDbHooks(db, [
      { model: "EvaluationPeriod", method: "first", timing: "after", run: () => reopenCurrentYear(publishedAt, "Mở lại để sửa điểm") },
    ]);
    const result = await readUnitResult(wrappedDb, "lcd-cntt", UNITS);
    expect(result).toEqual({ published: false, schoolYear: `${startYear}-${startYear + 1}` });
    expect(Object.keys(result).sort()).toEqual(["published", "schoolYear"]);
    expect((await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).first())!.publishedAt).toBeNull();
  });

  it("bị mở lại và đổi officialScore sau truy vấn hạng nhưng trước truy vấn DossierEntry thì trả chưa công bố", async () => {
    await setupThreeScored();
    const { publishedAt } = await publishCurrentYear();
    let markRankingRead!: () => void;
    const rankingRead = new Promise<void>((resolve) => { markRankingRead = resolve; });
    const wrappedDb = wrapDbHooks(db, [
      { model: "RankingResult", method: "all", timing: "after", run: () => { markRankingRead(); } },
      {
        model: "DossierEntry", method: "all", timing: "before",
        run: async () => {
          await rankingRead;
          await reopenCurrentYear(publishedAt, "Mở lại để sửa điểm mục");
          await scoreItem(year.dossiers.cntt.id, conditionItems[0].id, 1);
        },
      },
    ]);
    const result = await readUnitResult(wrappedDb, "lcd-cntt", UNITS);
    expect(result).toEqual({ published: false, schoolYear: `${startYear}-${startYear + 1}` });
    expect(Object.keys(result).sort()).toEqual(["published", "schoolYear"]);
    const updated = await db.orm.public.DossierEntry.where({ dossierId: year.dossiers.cntt.id, itemId: conditionItems[0].id }).first();
    expect(updated!.officialScore!.toNumber()).toBe(1);
  });
});

describe.skipIf(!adminUrl)("điểm tự chấm, tổng tiêu chí và cách ly dữ liệu", () => {
  it("tổng tiêu chí khớp criteriaScore đã lưu và lấy điểm tự chấm từ lần gửi chưa rút gần nhất", async () => {
    const extra = await createExtraCriteria();
    const allConditions = [...conditionItems, ...extra];
    await setupThreeScored(allConditions);
    await addMultiRoundSubmissions(year.dossiers.cntt.id, extra[0].id);
    await scoreItem(year.dossiers.cntt.id, deductionItem.id, 2);
    await publishCurrentYear();

    const result = (await readUnitResult(db, "lcd-cntt", UNITS)) as PublishedUnitResult;
    const saved = (await db.orm.public.RankingResult.where({ dossierId: year.dossiers.cntt.id }).first())!;
    expect(result.published).toBe(true);
    expect(sumBig(result.criteria.map((c) => c.officialScore)).isEqualTo(result.unit.criteriaScore)).toBe(true);
    expect(result.unit.criteriaScore.isEqualTo(saved.criteriaScore)).toBe(true);
    expect(result.criteria.every((c) => sumBig(c.conditions.map((i) => i.officialScore)).isEqualTo(c.officialScore))).toBe(true);
    expect(result.unit.deductionScore.toNumber()).toBe(2);
    expect(result.deduction.officialTotal.toNumber()).toBe(2);
    expect(result.unit.totalScore.isEqualTo(result.unit.criteriaScore.plus(result.unit.bonusScore).minus(result.unit.deductionScore))).toBe(true);
    const tc2 = result.criteria.find(({ code }) => code === "TC2")!;
    const tc3 = result.criteria.find(({ code }) => code === "TC3")!;
    expect(tc2.conditions.find(({ code }) => code === "TC2.ND1.1")!.selfScore!.toNumber()).toBe(4);
    expect(tc2.conditions.find(({ code }) => code === "TC2.ND1.2")!.selfScore).toBeNull();
    expect(tc3.selfScore).toBeNull();
    expect(result.unit.selfTotalScore.toNumber()).toBe(4);
  });

  it("bảng xếp hạng chỉ trả thông tin công khai và không lộ điểm chi tiết của đơn vị khác", async () => {
    await setupThreeScored();
    await scoreItem(year.dossiers.dien.id, bonusItems[0].id, 9);
    await scoreItem(year.dossiers.dien.id, deductionItem.id, 1);
    await publishCurrentYear();

    const result = (await readUnitResult(db, "lcd-cntt", UNITS)) as PublishedUnitResult;
    expect(result.standings.map(({ unitId, isCurrentUnit }) => [unitId, isCurrentUnit])).toEqual([
      ["lcd-cntt", true], ["lcd-dien", false], ["lcd-xaydung", false],
    ]);
    for (const row of result.standings) {
      expect(Object.keys(row).sort()).toEqual(STANDING_KEYS);
    }
    expect(result.bonus.officialTotal.toNumber()).toBe(0);
    expect(result.deduction.officialTotal.toNumber()).toBe(0);
  });
});

describe.skipIf(!adminUrl)("điểm thưởng vượt trần", () => {
  it("cắt tổng điểm thưởng chính thức và tự chấm ở trần cấu hình", async () => {
    await db.orm.public.CriteriaSet.where({ id: year.criteriaSet.id }).updateFirst({ bonusCap: points(10) });
    await setupThreeScored();
    await submitBonusScore(year.dossiers.cntt.id, bonusItems[0].id, 1, 6);
    await submitBonusScore(year.dossiers.cntt.id, bonusItems[1].id, 2, 7);
    await scoreItem(year.dossiers.cntt.id, bonusItems[0].id, 7);
    await scoreItem(year.dossiers.cntt.id, bonusItems[1].id, 8);
    await publishCurrentYear();

    const result = (await readUnitResult(db, "lcd-cntt", UNITS)) as PublishedUnitResult;
    expect(result.bonus.items.map(({ code, officialScore, selfScore }) => [code, officialScore.toNumber(), selfScore!.toNumber()])).toEqual([
      ["DT1", 7, 6], ["DT2", 8, 7],
    ]);
    expect(result.bonus.rawOfficialTotal.toNumber()).toBe(15);
    expect(result.bonus.cap.toNumber()).toBe(10);
    expect(result.bonus.officialTotal.toNumber()).toBe(10);
    expect(result.unit.bonusScore.toNumber()).toBe(10);
    expect(result.bonus.selfTotal.toNumber()).toBe(10);
    expect(result.unit.totalScore.isEqualTo(result.unit.criteriaScore.plus(10).minus(result.unit.deductionScore))).toBe(true);
  });
});

describe.skipIf(!adminUrl)("lỗi dữ liệu khi đã công bố", () => {
  it("đã công bố mà đơn vị không có hồ sơ thì ném lỗi nêu năm học và đơn vị", async () => {
    await setupThreeScored();
    await publishCurrentYear();
    const extraUnit = { id: "lcd-extra", name: "Liên chi đoàn thiếu hồ sơ" };
    await expect(readUnitResult(db, extraUnit.id, [...UNITS, extraUnit])).rejects.toThrow(
      new RegExp(`${startYear}–${startYear + 1}.*${extraUnit.name}.*${extraUnit.id}`),
    );
  });

  it("đã công bố mà đơn vị thiếu kết quả xếp loại thì ném lỗi nêu năm học và đơn vị", async () => {
    await setupThreeScored();
    await db.orm.public.EvaluationPeriod.where({ id: year.period.id })
      .updateFirst({ publishedAt: new Date(), status: "locked" });
    await expect(readUnitResult(db, "lcd-cntt", UNITS)).rejects.toThrow(
      new RegExp(`${startYear}–${startYear + 1}.*${UNITS[0].name}.*lcd-cntt`),
    );
  });
});
