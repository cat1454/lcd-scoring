import "dotenv/config";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { RankingUnit } from "@/modules/ranking";
import {
  createAccounts,
  createTestDatabase,
  createYear,
  type Database,
  PARAMS,
  points,
  type Year,
} from "@/prisma/test-database";

import { ALL_STEPS_DONE } from "./current-step";

// period-overview nhập "@/modules/ranking" (xuất RankingScreen kéo theo "@/modules/auth" và next-auth, không nạp được trong Vitest).
vi.mock("@/modules/auth", () => ({}));

const { readPeriodOverview } = await import("./period-overview");

/** Chỉ chạy khi có TEST_DATABASE_URL (xem README). */
const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;
const UNITS: RankingUnit[] = [
  { id: "lcd-cntt", name: "Liên chi đoàn khoa Công nghệ Thông tin" },
  { id: "lcd-dien", name: "Liên chi đoàn khoa Điện" },
  { id: "lcd-xaydung", name: "Liên chi đoàn khoa Xây dựng" },
];

let db: Database;
let dropDatabase: (() => Promise<void>) | undefined;
let schoolUnionId: string;
let startYear = 2300;

beforeAll(async () => {
  if (!adminUrl) return;
  ({ db, drop: dropDatabase } = await createTestDatabase(adminUrl));
  schoolUnionId = await createAccounts(db);
}, SETUP_TIMEOUT_MS);

afterAll(() => dropDatabase?.(), SETUP_TIMEOUT_MS);

async function setupYear(finalized = true) {
  startYear += 1;
  const year = await createYear(db, startYear);
  await db.orm.public.AwardTitle.create({
    criteriaSetId: year.criteriaSet.id, code: "not_achieved", name: "Chưa đạt danh hiệu", position: 3, tieBreakers: [],
  });
  if (finalized) {
    await db.orm.public.CriteriaSet.where({ id: year.criteriaSet.id })
      .updateFirst({ finalizedAt: new Date(), finalizedById: schoolUnionId });
  }
  const label = `${startYear}–${startYear + 1}`;
  return { year, label };
}

function addSubmission(dossierId: string, round: number, withdrawn = false) {
  return db.orm.public.DossierSubmission.create({
    dossierId, round, boardConfirmed: true, submittedById: schoolUnionId,
    ...(withdrawn ? { withdrawnAt: new Date(), withdrawnById: schoolUnionId, withdrawalReason: "Rút thử" } : {}),
  });
}

async function addBonusSubmission(year: Year, dossierId: string, round: number) {
  const bonus = await db.orm.public.ScoringItem.create({
    criteriaSetId: year.criteriaSet.id, sectionId: null, kind: "bonus", code: "DT1",
    position: PARAMS.length + 1, title: "Thưởng 1", maxPoints: points(10),
    scoringParams: JSON.parse(JSON.stringify(PARAMS[6])), dataSource: "unit_declaration",
    requiresDeclaration: true, requiredEvidence: ["Báo cáo tổng kết"], reviewChecks: [], countsActivityOnce: true,
  });
  const entry = await db.orm.public.DossierEntry.create({
    dossierId, criteriaSetId: year.criteriaSet.id, itemId: bonus.id, status: "submitted",
  });
  const sending = await addSubmission(dossierId, round, false);
  await db.orm.public.EntrySubmission.create({ entryId: entry.id, dossierId, round: 1, dossierSubmissionId: sending.id });
}

async function scoreAllUnits(year: Year) {
  const xaydung = await db.orm.public.Dossier.create({
    periodId: year.period.id, criteriaSetId: year.criteriaSet.id, unitId: "lcd-xaydung",
  });
  const conditionItems = year.items.filter(({ kind }) => kind === "condition");
  const dossierIds = [year.dossiers.cntt.id, year.dossiers.dien.id, xaydung.id];
  const entries = dossierIds.flatMap((dossierId) =>
    conditionItems.map((item) => ({
      dossierId, criteriaSetId: year.criteriaSet.id, itemId: item.id, status: "scored" as const,
      officialScore: points(1), scoredById: schoolUnionId, scoredAt: new Date(),
    })),
  );
  await db.orm.public.DossierEntry.createAndCount(entries);
}

describe.skipIf(!adminUrl)("chưa có kỳ đánh giá", () => {
  it("CSDL trống thì chưa có năm học và đang ở bước 1", async () => {
    expect(await readPeriodOverview(db, UNITS)).toEqual({ years: [], currentStep: 1 });
  });
});

describe.skipIf(!adminUrl)("chốt bộ tiêu chí và lần gửi", () => {
  it("chưa chốt bộ tiêu chí thì chưa có năm học và đang ở bước 1", async () => {
    await setupYear(false);
    expect(await readPeriodOverview(db, UNITS)).toEqual({ years: [], currentStep: 1 });
  });

  it("đã chốt bộ tiêu chí, chưa có lần gửi thì ở bước 2", async () => {
    const { label } = await setupYear();
    expect(await readPeriodOverview(db, UNITS)).toEqual({ years: [label], currentStep: 2 });
  });

  it("mọi lần gửi đã rút vẫn ở bước 2; có lần gửi mới chưa rút chuyển sang bước 4", async () => {
    const { year, label } = await setupYear();
    await addSubmission(year.dossiers.cntt.id, 1, true);
    expect(await readPeriodOverview(db, UNITS)).toEqual({ years: [label], currentStep: 2 });
    await addSubmission(year.dossiers.cntt.id, 2, false);
    expect(await readPeriodOverview(db, UNITS)).toEqual({ years: [label], currentStep: 4 });
  });

  it("có lần gửi chưa rút nhưng còn mục thưởng đã nộp chưa chấm vẫn ở bước 4", async () => {
    const { year, label } = await setupYear();
    await scoreAllUnits(year);
    await addBonusSubmission(year, year.dossiers.cntt.id, 1);
    expect(await readPeriodOverview(db, UNITS)).toEqual({ years: [label], currentStep: 4 });
  });
});

describe.skipIf(!adminUrl)("đủ điểm và công bố", () => {
  it("đủ điểm mọi đơn vị và có lần gửi chưa rút là bước 5; thiếu đơn vị vẫn là bước 4", async () => {
    const { year, label } = await setupYear();
    await scoreAllUnits(year);
    await addSubmission(year.dossiers.cntt.id, 1);
    expect(await readPeriodOverview(db, UNITS)).toEqual({ years: [label], currentStep: 5 });
    expect(await readPeriodOverview(db)).toEqual({ years: [label], currentStep: 4 });
  });

  it("đủ điểm mọi điều kiện nhưng chưa đơn vị nào có lần gửi chưa rút vẫn là bước 2", async () => {
    const { year, label } = await setupYear();
    await scoreAllUnits(year);
    expect(await readPeriodOverview(db, UNITS)).toEqual({ years: [label], currentStep: 2 });
  });

  it("đã công bố là xong cả 5 bước kể cả chưa có lần gửi; mở lại quay về bước 2", async () => {
    const { year, label } = await setupYear();
    await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).updateFirst({ publishedAt: new Date() });
    expect(await readPeriodOverview(db, UNITS)).toEqual({ years: [label], currentStep: ALL_STEPS_DONE });
    await db.orm.public.EvaluationPeriod.where({ id: year.period.id }).updateFirst({ publishedAt: null });
    expect(await readPeriodOverview(db, UNITS)).toEqual({ years: [label], currentStep: 2 });
  });

  it("chỉ xét năm học mới nhất khi đã có năm cũ", async () => {
    const older = await setupYear();
    await addSubmission(older.year.dossiers.cntt.id, 1);
    await db.orm.public.EvaluationPeriod.where({ id: older.year.period.id }).updateFirst({ publishedAt: new Date() });
    const latest = await setupYear();
    expect(await readPeriodOverview(db, UNITS)).toEqual({ years: [latest.label], currentStep: 2 });
  });
});
