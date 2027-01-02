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

import type { RankingUnit } from "./board-state";
import { MAX_REOPEN_REASON_LENGTH } from "./publish-input";
import { publishRanking, PublishError, type PublishRankingInput } from "./publish-ranking";
import { readRankingBoard } from "./ranking-board";
import { reopenRanking } from "./reopen-ranking";

/** Chỉ chạy khi có TEST_DATABASE_URL (xem README). */
const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;
const UNITS: RankingUnit[] = [
  { id: "lcd-cntt", name: "Liên chi đoàn khoa Công nghệ Thông tin" },
  { id: "lcd-dien", name: "Liên chi đoàn khoa Điện" },
  { id: "lcd-xaydung", name: "Liên chi đoàn khoa Xây dựng" },
];
const EXTRA_UNITS: RankingUnit[] = [
  { id: "lcd-extra-1", name: "Liên chi đoàn bổ sung 1" },
  { id: "lcd-extra-2", name: "Liên chi đoàn bổ sung 2" },
];

let db: Database;
let dropDatabase: (() => Promise<void>) | undefined;
let schoolUnionId: string;
let startYear = 2300;
let year: Year;
let conditionItems: Year["items"];
let deductionItem: Year["items"][number];
let bonusItem: Year["items"][number];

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
  bonusItem = await db.orm.public.ScoringItem.create({
    criteriaSetId: year.criteriaSet.id, sectionId: null, kind: "bonus", code: "DT1",
    position: PARAMS.length + 1, title: "Thưởng 1", maxPoints: points(10),
    scoringParams: JSON.parse(JSON.stringify(PARAMS[6])), dataSource: "unit_declaration",
    requiresDeclaration: true, requiredEvidence: ["Báo cáo tổng kết"], reviewChecks: [], countsActivityOnce: true,
  });
  conditionItems = year.items.filter(({ kind }) => kind === "condition");
  deductionItem = year.items.find(({ kind }) => kind === "deduction")!;
});

const finalizeCriteria = () => db.orm.public.CriteriaSet.where({ id: year.criteriaSet.id })
  .updateFirst({ finalizedAt: new Date(), finalizedById: schoolUnionId });

const createDossier = (unitId: string) => db.orm.public.Dossier.create({
  periodId: year.period.id, criteriaSetId: year.criteriaSet.id, unitId,
});

async function scoreConditions(dossierId: string, firstScore: number, restScore = 0) {
  await db.orm.public.DossierEntry.createAndCount(conditionItems.map((item, index) => ({
    dossierId, criteriaSetId: year.criteriaSet.id, itemId: item.id, status: "scored" as const,
    officialScore: points(index === 0 ? firstScore : restScore), scoredById: schoolUnionId, scoredAt: new Date(),
  })));
}

async function setupThreeScored() {
  await finalizeCriteria();
  const xaydung = await createDossier("lcd-xaydung");
  await scoreConditions(year.dossiers.cntt.id, 90);
  await scoreConditions(year.dossiers.dien.id, 85);
  await scoreConditions(xaydung.id, 70);
  return { xaydung };
}

async function setupFiveWithTie() {
  await finalizeCriteria();
  await db.orm.public.Unit.createAndCount(EXTRA_UNITS, { onConflict: "skip", conflictOn: ["id"] });
  const [xaydung, extra1, extra2] = await Promise.all([
    createDossier("lcd-xaydung"), createDossier("lcd-extra-1"), createDossier("lcd-extra-2"),
  ]);
  await Promise.all([
    scoreConditions(year.dossiers.cntt.id, 100), scoreConditions(year.dossiers.dien.id, 100),
    scoreConditions(xaydung.id, 90), scoreConditions(extra1.id, 85), scoreConditions(extra2.id, 80),
  ]);
  return [...UNITS, ...EXTRA_UNITS];
}

const publish = (units: RankingUnit[], openedVersion: string, extra: Partial<PublishRankingInput> = {}) =>
  publishRanking(db, units, { actorId: schoolUnionId, openedVersion, council: null, ...extra });

const reopen = (reason: string, publishedAt: Date | string, periodId = year.period.id) =>
  reopenRanking(db, {
    actorId: schoolUnionId,
    periodId,
    publishedAt: typeof publishedAt === "string" ? publishedAt : publishedAt.toISOString(),
    reason,
  });

async function readSavedScores() {
  const entries = await db.orm.public.DossierEntry.where({ criteriaSetId: year.criteriaSet.id })
    .orderBy((row) => row.id.asc()).all();
  return entries.map(({ id, status, officialScore }) => ({ id, status, score: officialScore?.toFixed() ?? null }));
}

describe.skipIf(!adminUrl)("từ chối mở lại khi chưa đủ điều kiện", () => {
  it("kỳ chưa công bố thì từ chối và không đổi gì", async () => {
    await setupThreeScored();
    const beforePeriod = (await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).first())!;
    const beforeEntries = await readSavedScores();
    const beforeLogs = (await db.orm.public.AuditLog.all()).length;

    await expect(reopen("Nhập nhầm điểm", "2027-08-10T00:00:00.000Z")).rejects.toThrow(PublishError);

    const afterPeriod = (await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).first())!;
    expect(afterPeriod).toMatchObject({ status: beforePeriod.status, publishedAt: null });
    expect(await readSavedScores()).toEqual(beforeEntries);
    expect((await db.orm.public.AuditLog.all()).length).toBe(beforeLogs);
  });

  it("lý do rỗng hoặc quá 1000 ký tự thì từ chối và giữ nguyên kết quả đã công bố", async () => {
    await setupThreeScored();
    const board = (await readRankingBoard(db, UNITS))!;
    const { publishedAt } = await publish(UNITS, board.version);
    const beforeEntries = await readSavedScores();
    const beforeLogs = (await db.orm.public.AuditLog.all()).length;

    await expect(reopen("   ", publishedAt)).rejects.toThrow(PublishError);
    await expect(reopen("a".repeat(MAX_REOPEN_REASON_LENGTH + 1), publishedAt)).rejects.toThrow(PublishError);

    const period = (await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).first())!;
    expect(period).toMatchObject({ status: "locked", publishedAt });
    expect(await db.orm.public.RankingResult.where({ criteriaSetId: year.criteriaSet.id }).all()).toHaveLength(3);
    expect(await readSavedScores()).toEqual(beforeEntries);
    expect((await db.orm.public.AuditLog.all()).length).toBe(beforeLogs);
  });
});

describe.skipIf(!adminUrl)("mở lại gỡ kết quả, mở khóa điểm và ghi nhật ký", () => {
  it("mở lại xóa RankingResult, giữ nguyên điểm, chỉ mở khóa mục locked và ghi kết quả cũ", async () => {
    await setupThreeScored();
    await db.orm.public.DossierEntry.create({
      dossierId: year.dossiers.cntt.id, criteriaSetId: year.criteriaSet.id, itemId: bonusItem.id, status: "not_submitted",
    });
    await db.orm.public.DossierEntry.create({
      dossierId: year.dossiers.cntt.id, criteriaSetId: year.criteriaSet.id, itemId: deductionItem.id,
      status: "scored", officialScore: points(2), scoredById: schoolUnionId, scoredAt: new Date(),
    });
    const beforePublish = await readSavedScores();
    const board = (await readRankingBoard(db, UNITS))!;
    const { publishedAt } = await publish(UNITS, board.version);
    const [publishLog] = await db.orm.public.AuditLog.where({ action: "period.publish", entityId: year.period.id }).all();

    await reopen("  Cần rà soát lại minh chứng  ", publishedAt);

    const period = (await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).first())!;
    expect(period).toMatchObject({ status: "reviewing", publishedAt: null });
    expect(await db.orm.public.RankingResult.where({ criteriaSetId: year.criteriaSet.id }).all()).toHaveLength(0);
    expect(await readSavedScores()).toEqual(beforePublish);
    expect((await readRankingBoard(db, UNITS))!.period.publishedAt).toBeNull();

    const lockedIds = beforePublish.filter(({ status }) => status === "scored").map(({ id }) => id);
    const unlockLogs = await db.orm.public.AuditLog.where({ action: "entry.unlock" })
      .where((row) => row.entityId.in(lockedIds)).all();
    expect(unlockLogs).toHaveLength(lockedIds.length);
    const [reopenLog] = await db.orm.public.AuditLog.where({ action: "period.reopen", entityId: year.period.id }).all();
    expect(reopenLog.reason).toBe("Cần rà soát lại minh chứng");
    expect(reopenLog.oldValue).toEqual(publishLog.newValue);
    expect(reopenLog.newValue).toEqual({ status: "reviewing", publishedAt: null });
  });

  it("nhật ký mở lại giữ nguyên councilDecision giống lúc công bố", async () => {
    const units = await setupFiveWithTie();
    const board = (await readRankingBoard(db, units))!;
    const { publishedAt } = await publish(units, board.version, { council: { unitIds: ["lcd-dien"], reason: "Thành tích phong trào" } });
    const [publishLog] = await db.orm.public.AuditLog.where({ action: "period.publish", entityId: year.period.id }).all();

    await reopen("a".repeat(MAX_REOPEN_REASON_LENGTH), publishedAt);

    const [reopenLog] = await db.orm.public.AuditLog.where({ action: "period.reopen", entityId: year.period.id }).all();
    expect(reopenLog.oldValue).toEqual(publishLog.newValue);
  });
});

describe.skipIf(!adminUrl)("công bố lại sau khi sửa điểm và mở lại đồng thời", () => {
  it("sửa điểm sau khi mở lại rồi công bố lại ra kết quả mới", async () => {
    await setupThreeScored();
    const firstBoard = (await readRankingBoard(db, UNITS))!;
    const { publishedAt } = await publish(UNITS, firstBoard.version);
    await reopen("Chỉnh điểm khoa Điện", publishedAt);

    await db.orm.public.DossierEntry
      .where({ dossierId: year.dossiers.dien.id, itemId: conditionItems[0].id })
      .updateFirst({ officialScore: points(98) });

    const secondBoard = (await readRankingBoard(db, UNITS))!;
    await publish(UNITS, secondBoard.version);

    const saved = await db.orm.public.RankingResult.where({ criteriaSetId: year.criteriaSet.id })
      .orderBy((row) => row.rank.asc()).include("dossier").include("awardTitle").all();
    expect(saved.map((r) => [r.dossier.unitId, r.totalScore.toNumber(), r.rank, r.awardTitle.code])).toEqual([
      ["lcd-dien", 98, 1, "advanced"],
      ["lcd-cntt", 90, 2, "advanced"],
      ["lcd-xaydung", 70, 3, "not_achieved"],
    ]);
    const entries = await db.orm.public.DossierEntry.where({ criteriaSetId: year.criteriaSet.id }).all();
    expect(entries.every(({ status }) => status === "locked")).toBe(true);
  });

  it("hai lần mở lại cùng lúc chỉ một lần thành công", async () => {
    await setupThreeScored();
    const board = (await readRankingBoard(db, UNITS))!;
    const { publishedAt } = await publish(UNITS, board.version);
    const entryIds = (await db.orm.public.DossierEntry.where({ criteriaSetId: year.criteriaSet.id }).all())
      .map(({ id }) => id);

    const outcomes = await Promise.allSettled([reopen("Lý do 1", publishedAt), reopen("Lý do 2", publishedAt)]);

    expect(outcomes.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(outcomes.find(({ status }) => status === "rejected")).toMatchObject({ reason: expect.any(PublishError) });
    expect(await db.orm.public.AuditLog.where({ action: "period.reopen", entityId: year.period.id }).all()).toHaveLength(1);
    const unlockLogs = await db.orm.public.AuditLog.where({ action: "entry.unlock" })
      .where((row) => row.entityId.in(entryIds)).all();
    expect(unlockLogs).toHaveLength(entryIds.length);
  });
});

describe.skipIf(!adminUrl)("chặn mở lại nhầm từ tab cũ", () => {
  it("công bố lại lần hai thì yêu cầu mở lại với publishedAt lần đầu bị từ chối và giữ nguyên bản mới", async () => {
    await setupThreeScored();
    const firstBoard = (await readRankingBoard(db, UNITS))!;
    const first = await publish(UNITS, firstBoard.version);
    await reopen("Chỉnh điểm khoa Điện", first.publishedAt);
    await db.orm.public.DossierEntry
      .where({ dossierId: year.dossiers.dien.id, itemId: conditionItems[0].id })
      .updateFirst({ officialScore: points(98) });
    await new Promise((resolve) => setTimeout(resolve, 10));
    const secondBoard = (await readRankingBoard(db, UNITS))!;
    const second = await publish(UNITS, secondBoard.version);
    const logsBefore = (await db.orm.public.AuditLog.all()).length;

    await expect(reopen("Tab cũ", first.publishedAt)).rejects.toThrow(/đã thay đổi từ lúc mở trang/);

    const period = (await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).first())!;
    expect(period).toMatchObject({ status: "locked", publishedAt: second.publishedAt });
    const saved = await db.orm.public.RankingResult.where({ criteriaSetId: year.criteriaSet.id })
      .orderBy((row) => row.rank.asc()).include("dossier").all();
    expect(saved.map((r) => [r.dossier.unitId, r.totalScore.toNumber(), r.rank])).toEqual([
      ["lcd-dien", 98, 1], ["lcd-cntt", 90, 2], ["lcd-xaydung", 70, 3],
    ]);
    const entries = await db.orm.public.DossierEntry.where({ criteriaSetId: year.criteriaSet.id }).all();
    expect(entries.every(({ status }) => status === "locked")).toBe(true);
    expect((await db.orm.public.AuditLog.all()).length).toBe(logsBefore);
  });

  it("sai periodId thì bị từ chối và giữ nguyên bản đang công bố", async () => {
    await setupThreeScored();
    const board = (await readRankingBoard(db, UNITS))!;
    const { publishedAt } = await publish(UNITS, board.version);
    const logsBefore = (await db.orm.public.AuditLog.all()).length;

    await expect(reopen("Sai kỳ", publishedAt, "00000000-0000-0000-0000-000000000000"))
      .rejects.toThrow(/đã thay đổi từ lúc mở trang/);

    const period = (await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).first())!;
    expect(period).toMatchObject({ status: "locked", publishedAt });
    expect(await db.orm.public.RankingResult.where({ criteriaSetId: year.criteriaSet.id }).all()).toHaveLength(3);
    const entries = await db.orm.public.DossierEntry.where({ criteriaSetId: year.criteriaSet.id }).all();
    expect(entries.every(({ status }) => status === "locked")).toBe(true);
    expect((await db.orm.public.AuditLog.all()).length).toBe(logsBefore);
  });
});
