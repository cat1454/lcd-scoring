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
import { publishRanking, PublishError, type PublishRankingInput } from "./publish-ranking";
import { readRankingBoard } from "./ranking-board";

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
let startYear = 2200;
let year: Year;
let conditionItems: Year["items"];
let deductionItem: Year["items"][number];
let bonusItems: Year["items"];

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
  bonusItems = await Promise.all([1, 2].map((index) => db.orm.public.ScoringItem.create({
    criteriaSetId: year.criteriaSet.id, sectionId: null, kind: "bonus", code: `DT${index}`,
    position: PARAMS.length + index, title: `Thưởng ${index}`, maxPoints: points(10),
    scoringParams: JSON.parse(JSON.stringify(PARAMS[6])), dataSource: "unit_declaration",
    requiresDeclaration: true, requiredEvidence: ["Báo cáo tổng kết"], reviewChecks: [], countsActivityOnce: true,
  })));
  conditionItems = year.items.filter(({ kind }) => kind === "condition");
  deductionItem = year.items.find(({ kind }) => kind === "deduction")!;
});

const finalizeCriteria = () => db.orm.public.CriteriaSet.where({ id: year.criteriaSet.id })
  .updateFirst({ finalizedAt: new Date(), finalizedById: schoolUnionId });

const createDossier = (unitId: string) => db.orm.public.Dossier.create({
  periodId: year.period.id, criteriaSetId: year.criteriaSet.id, unitId,
});

async function scoreConditions(dossierId: string, firstScore: number, restScore = 0, skipLast = false) {
  const target = skipLast ? conditionItems.slice(0, -1) : conditionItems;
  await db.orm.public.DossierEntry.createAndCount(target.map((item, index) => ({
    dossierId, criteriaSetId: year.criteriaSet.id, itemId: item.id, status: "scored" as const,
    officialScore: points(index === 0 ? firstScore : restScore), scoredById: schoolUnionId, scoredAt: new Date(),
  })));
}

async function scoreExtra(dossierId: string, itemId: string, score: number) {
  return db.orm.public.DossierEntry.create({
    dossierId, criteriaSetId: year.criteriaSet.id, itemId, status: "scored",
    officialScore: points(score), scoredById: schoolUnionId, scoredAt: new Date(),
  });
}

async function submitBonus(dossierId: string, itemId: string, round: number, withdrawn = false) {
  const { DossierEntry, DossierSubmission, EntrySubmission } = db.orm.public;
  const entry = await DossierEntry.create({
    dossierId, criteriaSetId: year.criteriaSet.id, itemId, status: withdrawn ? "not_submitted" : "submitted",
  });
  const sending = await DossierSubmission.create({
    dossierId, round, boardConfirmed: true, submittedById: schoolUnionId,
    ...(withdrawn ? { withdrawnAt: new Date(), withdrawnById: schoolUnionId, withdrawalReason: "Rút thử" } : {}),
  });
  await EntrySubmission.create({ entryId: entry.id, dossierId, round: 1, dossierSubmissionId: sending.id });
}

async function setupThreeScored() {
  await finalizeCriteria();
  const xaydung = await createDossier("lcd-xaydung");
  await scoreConditions(year.dossiers.cntt.id, 90);
  await scoreConditions(year.dossiers.dien.id, 85);
  await scoreConditions(xaydung.id, 70);
  return { xaydung };
}

const publish = (units: RankingUnit[], openedVersion: string, extra: Partial<PublishRankingInput> = {}) =>
  publishRanking(db, units, { actorId: schoolUnionId, openedVersion, council: null, ...extra });

describe.skipIf(!adminUrl)("thiếu điểm và mục thưởng", () => {
  it("chưa chốt bộ tiêu chí thì readRankingBoard trả null", async () => {
    expect(await readRankingBoard(db, UNITS)).toBeNull();
  });

  it("đơn vị chưa có hồ sơ và thiếu 1 điều kiện đều bị từ chối kèm số lượng thiếu", async () => {
    await finalizeCriteria();
    await scoreConditions(year.dossiers.cntt.id, 90);
    await scoreConditions(year.dossiers.dien.id, 85, 0, true);
    const board = (await readRankingBoard(db, UNITS))!;
    expect(board.missing.map(({ unitId, items }) => [unitId, items.length])).toEqual([
      ["lcd-dien", 1], ["lcd-xaydung", conditionItems.length],
    ]);
    await expect(publish(UNITS, board.version)).rejects.toThrow(
      new RegExp(`2 Liên chi đoàn.*${conditionItems.length + 1} mục`),
    );
  });

  it("mục thưởng đã nộp chưa chấm bị chặn; mục thưởng không nộp hoặc đã rút thì không", async () => {
    const { xaydung } = await setupThreeScored();
    await submitBonus(year.dossiers.cntt.id, bonusItems[0].id, 1, false);
    await submitBonus(year.dossiers.dien.id, bonusItems[0].id, 1, true);
    const blocked = (await readRankingBoard(db, UNITS))!;
    expect(blocked.missing).toEqual([
      { unitId: "lcd-cntt", unitName: UNITS[0].name, items: [{ code: "DT1", title: "Thưởng 1", kind: "bonus" }] },
    ]);
    await expect(publish(UNITS, blocked.version)).rejects.toThrow(PublishError);

    await db.orm.public.DossierEntry.where({ dossierId: year.dossiers.cntt.id, itemId: bonusItems[0].id })
      .updateFirst({ status: "scored", officialScore: points(3), scoredById: schoolUnionId, scoredAt: new Date() });
    await scoreExtra(xaydung.id, bonusItems[1].id, 5);
    const ready = (await readRankingBoard(db, UNITS))!;
    expect(ready.missing).toEqual([]);
    await expect(publish(UNITS, ready.version)).resolves.toMatchObject({ publishedAt: expect.any(Date) });
  });
});

describe.skipIf(!adminUrl)("công bố xếp loại", () => {
  it("lưu đúng kết quả, khóa điểm, ghi nhật ký và đọc lại nguyên trạng", async () => {
    await setupThreeScored();
    await scoreExtra(year.dossiers.cntt.id, bonusItems[0].id, 6);
    await scoreExtra(year.dossiers.cntt.id, deductionItem.id, 2);
    const board = (await readRankingBoard(db, UNITS))!;
    const { publishedAt } = await publish(UNITS, board.version);

    const period = (await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).first())!;
    expect(period).toMatchObject({ status: "locked", publishedAt });
    const results = await db.orm.public.RankingResult.where({ criteriaSetId: year.criteriaSet.id })
      .orderBy((row) => row.rank.asc()).include("dossier").include("awardTitle").all();
    expect(results.map((r) => [r.dossier.unitId, r.totalScore.toNumber(), r.rank, r.awardTitle.code, r.councilDecision])).toEqual([
      ["lcd-cntt", 94, 1, "advanced", null],
      ["lcd-dien", 85, 2, "advanced", null],
      ["lcd-xaydung", 70, 3, "not_achieved", null],
    ]);
    const entries = await db.orm.public.DossierEntry.where({ criteriaSetId: year.criteriaSet.id }).all();
    expect(entries.every(({ status }) => status === "locked")).toBe(true);
    const lockLogs = await db.orm.public.AuditLog.where({ action: "entry.lock" })
      .where((row) => row.entityId.in(entries.map(({ id }) => id))).all();
    expect(lockLogs).toHaveLength(entries.length);
    const [periodLog] = await db.orm.public.AuditLog.where({ action: "period.publish", entityId: year.period.id }).all();
    expect(periodLog.reason).toBe(`Công bố xếp loại năm học ${startYear}–${startYear + 1}`);
    expect(periodLog.newValue).toMatchObject({
      status: "locked",
      results: [
        { unitId: "lcd-cntt", criteriaScore: "90", bonusScore: "6", deductionScore: "2", totalScore: "94", rank: 1, titleCode: "advanced" },
        { unitId: "lcd-dien", criteriaScore: "85", bonusScore: "0", deductionScore: "0", totalScore: "85", rank: 2, titleCode: "advanced" },
        { unitId: "lcd-xaydung", criteriaScore: "70", bonusScore: "0", deductionScore: "0", totalScore: "70", rank: 3, titleCode: "not_achieved" },
      ],
    });
    expect((await readRankingBoard(db, UNITS))!.rows.map(({ unitId, rank }) => [unitId, rank])).toEqual([
      ["lcd-cntt", 1], ["lcd-dien", 2], ["lcd-xaydung", 3],
    ]);
  });

  it("không có nhóm đồng điểm mà vẫn gửi quyết định Hội đồng thì từ chối", async () => {
    await setupThreeScored();
    const board = (await readRankingBoard(db, UNITS))!;
    await expect(publish(UNITS, board.version, { council: { unitIds: ["lcd-cntt"], reason: "Nhầm" } }))
      .rejects.toThrow(/Tải lại trang/);
  });
});

describe.skipIf(!adminUrl)("công bố đồng thời và sửa điểm song song", () => {
  it("hai lần công bố cùng lúc chỉ một lần thành công và chỉ một bộ kết quả", async () => {
    await setupThreeScored();
    const board = (await readRankingBoard(db, UNITS))!;
    const outcomes = await Promise.allSettled([publish(UNITS, board.version), publish(UNITS, board.version)]);
    expect(outcomes.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(outcomes.find(({ status }) => status === "rejected")).toMatchObject({ reason: expect.any(PublishError) });
    const results = await db.orm.public.RankingResult.where({ criteriaSetId: year.criteriaSet.id }).all();
    expect(results).toHaveLength(3);
  });

  it("điểm bị sửa trong giao dịch khác đang mở thì công bố phải chờ rồi từ chối vì version đổi", async () => {
    await setupThreeScored();
    const board = (await readRankingBoard(db, UNITS))!;
    const entry = (await db.orm.public.DossierEntry.where({
      dossierId: year.dossiers.dien.id, itemId: conditionItems[0].id,
    }).first())!;
    let publishing: Promise<unknown> | undefined;
    await db.transaction(async (tx) => {
      await tx.orm.public.DossierEntry.where({ id: entry.id }).forUpdate().first();
      await tx.orm.public.DossierEntry.where({ id: entry.id }).updateFirst({ officialScore: points(95) });
      publishing = publish(UNITS, board.version).catch((error: Error) => error.message);
      await new Promise((resolve) => setTimeout(resolve, 300));
    });
    expect(await publishing).toMatch(/đã thay đổi/);
    expect((await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).first())!.publishedAt).toBeNull();
    expect((await db.orm.public.DossierEntry.where({ id: entry.id }).first())!.officialScore!.toNumber()).toBe(95);
  });
});

describe.skipIf(!adminUrl)("đồng điểm cần Hội đồng và hoàn tác khi lỗi", () => {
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

  it("thiếu quyết định hoặc thiếu lý do thì từ chối; quyết định đúng thì chỉ ghi councilDecision cho nhóm chờ", async () => {
    const units = await setupFiveWithTie();
    const board = (await readRankingBoard(db, units))!;
    expect(board.councilCase).toEqual({ titleCode: "excellent", seats: 1, unitIds: ["lcd-cntt", "lcd-dien"] });
    const logsBefore = (await db.orm.public.AuditLog.all()).length;
    await expect(publish(units, board.version)).rejects.toThrow(PublishError);
    await expect(publish(units, board.version, { council: { unitIds: ["lcd-dien"], reason: "  " } })).rejects.toThrow(PublishError);
    expect((await db.orm.public.AuditLog.all()).length).toBe(logsBefore);

    await publish(units, board.version, { council: { unitIds: ["lcd-dien"], reason: "Thành tích phong trào" } });
    const saved = await db.orm.public.RankingResult.where({ criteriaSetId: year.criteriaSet.id })
      .orderBy((row) => row.rank.asc()).include("dossier").include("awardTitle").all();
    expect(saved.map((r) => [r.dossier.unitId, r.rank, r.awardTitle.code, r.councilDecision])).toEqual([
      ["lcd-dien", 1, "excellent", "Thành tích phong trào"],
      ["lcd-cntt", 2, "advanced", "Thành tích phong trào"],
      ["lcd-xaydung", 3, "advanced", null],
      ["lcd-extra-1", 4, "advanced", null],
      ["lcd-extra-2", 5, "advanced", null],
    ]);
    const [periodLog] = await db.orm.public.AuditLog.where({ action: "period.publish", entityId: year.period.id }).all();
    expect(periodLog.newValue).toMatchObject({
      councilDecision: { titleCode: "excellent", unitIds: ["lcd-dien"], reason: "Thành tích phong trào" },
    });
  });

  it("lỗi giữa chừng thì không lưu kết quả, không khóa điểm và không đổi kỳ", async () => {
    await setupThreeScored();
    const board = (await readRankingBoard(db, UNITS))!;
    const logsBefore = (await db.orm.public.AuditLog.all()).length;
    await expect(publish(UNITS, board.version, { actorId: "00000000-0000-0000-0000-000000000000" })).rejects.toThrow();
    expect(await db.orm.public.RankingResult.where({ criteriaSetId: year.criteriaSet.id }).all()).toHaveLength(0);
    const entries = await db.orm.public.DossierEntry.where({ criteriaSetId: year.criteriaSet.id }).all();
    expect(entries.every(({ status }) => status === "scored")).toBe(true);
    expect((await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).first())!.publishedAt).toBeNull();
    expect((await db.orm.public.AuditLog.all()).length).toBe(logsBefore);
  });
});
