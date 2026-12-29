import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";

import postgres, { BigNumber } from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import { Client } from "pg";

import type { ScoringParams } from "@/modules/scoring";

import type { Contract } from "./contract.d";
import contractJson from "./contract.json" with { type: "json" };

/** CSDL tạm và dữ liệu mẫu cho các file *.db.test.ts. */

const PRISMA_CLI = "node_modules/prisma/dist/prisma.js";

const connect = (url: string) => postgres({ contract: contractFromJson<Contract>(contractJson), url });
export type Database = ReturnType<typeof connect>;

/**
 * Tạo một CSDL trống có tên ngẫu nhiên, chạy migration, trả về kết nối và hàm xóa đúng CSDL đó.
 * Không đụng tới CSDL ghi trong adminUrl.
 */
export async function createTestDatabase(adminUrl: string) {
  const name = `lcd_test_${randomUUID().replaceAll("-", "")}`;
  const admin = new Client({ connectionString: adminUrl });
  await admin.connect();
  await admin.query(`CREATE DATABASE "${name}"`);
  const dropDatabase = async () => {
    await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`);
    await admin.end();
  };

  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  try {
    // --no-advance-ref: không ghi gì vào thư mục migrations.
    execFileSync(process.execPath, [PRISMA_CLI, "db", "migrate", "--db", url.href, "--no-advance-ref"], { stdio: "pipe" });
  } catch (error) {
    await dropDatabase();
    throw error;
  }
  const db = connect(url.href);
  const drop = async () => {
    await db.close();
    await dropDatabase();
  };
  return { db, drop };
}

export const points = (value: number) => new BigNumber(value);

/** Mỗi kiểu chấm một ví dụ, theo đúng định dạng của module scoring. */
export const PARAMS: ScoringParams[] = [
  { type: "PASS_FAIL", points: 3 },
  {
    type: "COUNT_TIERS",
    tiers: [{ from: 5, points: 5 }, { from: 2, to: 5, points: 2 }],
    countingRule: { maxPerWeek: 1 },
    maxPoints: 5,
  },
  {
    type: "RATIO_TIERS",
    numerator: "completed",
    denominator: "total",
    roundAggregation: "average",
    tiers: [{ equals: 100, points: 3 }, { from: 70, to: 100, points: 2 }],
    maxPoints: 3,
  },
  {
    type: "PARTICIPATION_MODE",
    maxPoints: 3,
    modes: {
      self_organized: { type: "PASS_FAIL", points: 3, evidence: ["Kế hoạch đã duyệt"] },
      joined: { type: "PASS_FAIL", points: 2, evidence: [] },
    },
  },
  {
    type: "UNIT_SIZE_TIERS",
    maxPoints: 5,
    grouping: { attribute: "member_count", cutoffDate: "period_open_date" },
    numerator: "participants",
    denominator: "member_count",
    groups: [{ condition: { operator: ">=", threshold: 1000 }, tiers: [{ from: 10, points: 5 }] }],
  },
  { type: "POINTS_BY_OCCURRENCE", pointsByOccurrence: [1, 1, 2, 2], maxPoints: 6 },
  { type: "CAPPED_PER_ITEM", pointsPerItem: 5, maxPoints: 10 },
  {
    type: "AWARD_RANK",
    pointsByRank: { first: 10, second: 7, third: 5, consolation: 3 },
    aggregation: "max",
    maxPoints: 10,
  },
  { type: "QUALITATIVE_LEVEL", levels: [{ code: "good", description: "Tốt", points: 4 }], maxPoints: 4 },
  { type: "VIOLATION_DEDUCTION", pointsPerViolation: 2 },
  { type: "MANUAL_ENTRY", maxPoints: 3 },
];

function maxPointsOf(params: ScoringParams) {
  if (params.type === "VIOLATION_DEDUCTION") return null;
  return points(params.type === "PASS_FAIL" ? params.points : params.maxPoints);
}

export async function createAccounts(db: Database) {
  const { Account, Unit } = db.orm.public;
  const schoolUnion = await Account.create({ username: "doantruong", passwordHash: "x", role: "doan-truong" });
  for (const id of ["lcd-cntt", "lcd-dien", "lcd-xaydung"]) {
    await Unit.create({ id, name: id });
    await Account.create({ username: id, passwordHash: "x", role: "lcd", unitId: id });
  }
  return schoolUnion.id;
}

/** Tạo một năm học với đủ 11 kiểu tham số và hồ sơ của hai LCĐ. */
export async function createYear(db: Database, startYear: number) {
  const orm = db.orm.public;
  const period = await orm.EvaluationPeriod.create({
    schoolYear: `${startYear}-${startYear + 1}`,
    term: "full_year",
    status: "collecting",
    activityStartsOn: `${startYear}-09-01`,
    activityEndsOn: `${startYear + 1}-07-31`,
    submissionDeadline: new Date(`${startYear + 1}-08-07T16:59:59Z`),
  });
  const criteriaSet = await orm.CriteriaSet.create({ periodId: period.id, version: 1, bonusCap: points(168) });
  const criterion = await orm.Criterion.create({
    criteriaSetId: criteriaSet.id, code: "TC1", position: 1, title: "Công tác giáo dục",
  });
  const section = await orm.CriterionSection.create({
    criteriaSetId: criteriaSet.id, criterionId: criterion.id, code: "TC1.ND1", position: 1, title: "Học tập và làm theo Bác",
  });
  const title = await orm.AwardTitle.create({
    criteriaSetId: criteriaSet.id, code: "advanced", name: "Tiên tiến", position: 2, minTotalScore: points(80), tieBreakers: [],
  });
  await orm.AwardTitle.create({
    criteriaSetId: criteriaSet.id, code: "excellent", name: "Xuất sắc", position: 1, minTotalScore: points(80),
    quotaPercent: points(20), quotaRounding: "down", tieBreakers: ["criteria_score", "council"],
  });
  const items = [];
  for (const [index, scoringParams] of PARAMS.entries()) {
    items.push(await orm.ScoringItem.create(itemInput(criteriaSet.id, section.id, index + 1, scoringParams)));
  }
  const base = { periodId: period.id, criteriaSetId: criteriaSet.id };
  const dossiers = {
    cntt: await orm.Dossier.create({ ...base, unitId: "lcd-cntt", memberCount: 1200 }),
    dien: await orm.Dossier.create({ ...base, unitId: "lcd-dien" }),
  };
  return { period, criteriaSet, section, title, items, dossiers };
}

function itemInput(
  criteriaSetId: string,
  sectionId: string,
  position: number,
  scoringParams: ScoringParams,
) {
  const isDeduction = scoringParams.type === "VIOLATION_DEDUCTION";
  return {
    criteriaSetId,
    sectionId: isDeduction ? null : sectionId,
    kind: isDeduction ? ("deduction" as const) : ("condition" as const),
    code: `TC1.ND1.${position}`,
    position,
    title: scoringParams.type,
    maxPoints: maxPointsOf(scoringParams),
    scoringParams: JSON.parse(JSON.stringify(scoringParams)), // interface không gán thẳng được cho kiểu JSON
    dataSource: "unit_declaration" as const,
    requiresDeclaration: true,
    requiredEvidence: ["Báo cáo tổng kết"],
    reviewChecks: ["Có logo Đoàn"],
    countsActivityOnce: true,
  };
}

export type Year = Awaited<ReturnType<typeof createYear>>;

export function newItem(year: Year, params = PARAMS[0]) {
  return itemInput(year.criteriaSet.id, year.section.id, PARAMS.length + 1, params);
}

export function entryInput(year: Year, unit: keyof Year["dossiers"], itemIndex: number) {
  return {
    dossierId: year.dossiers[unit].id,
    criteriaSetId: year.criteriaSet.id,
    itemId: year.items[itemIndex].id,
    status: "submitted" as const,
  };
}

export function rankingInput(year: Year, scores: { criteriaScore?: BigNumber; totalScore: BigNumber }) {
  return {
    dossierId: year.dossiers.cntt.id,
    criteriaSetId: year.criteriaSet.id,
    awardTitleId: year.title.id,
    criteriaScore: points(80),
    bonusScore: points(12),
    deductionScore: points(2),
    rank: 1,
    ...scores,
  };
}
