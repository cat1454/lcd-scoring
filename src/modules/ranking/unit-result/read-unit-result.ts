import { BigNumber } from "@prisma/orm-postgres/runtime";

import { hasOfficialScore, type RankingEntryStatus, type RankingPeriod, type RankingUnit } from "../board-state";
import { formatSchoolYear } from "../format";
import { findLatestPeriod, type RankingDatabase } from "../ranking-board";
import { formatDisplayNumber } from "./format";

export interface UnitResultAwardTitle {
  code: string;
  name: string;
  position: number;
  minTotalScore: BigNumber | null;
  quotaPercent: BigNumber | null;
  quotaRounding: "down" | null;
  tieBreakers: readonly ("criteria_score" | "council")[];
}

interface UnitConditionResult {
  code: string;
  number: string;
  title: string;
  maxPoints: BigNumber;
  requiresDeclaration: boolean;
  officialScore: BigNumber;
  /** null khi điều kiện do Đoàn trường tự chấm, không có điểm tự chấm. */
  selfScore: BigNumber | null;
}

export interface UnitCriterionResult {
  code: string;
  number: string;
  title: string;
  maxPoints: BigNumber;
  officialScore: BigNumber;
  /** null khi mọi điều kiện trong tiêu chí đều do Đoàn trường tự chấm. */
  selfScore: BigNumber | null;
  selfMaxPoints: BigNumber;
  conditions: UnitConditionResult[];
}

interface UnitBonusItemResult {
  code: string;
  number: string;
  title: string;
  maxPoints: BigNumber;
  requiresDeclaration: boolean;
  officialScore: BigNumber;
  selfScore: BigNumber | null;
}

export interface UnitBonusResult {
  items: UnitBonusItemResult[];
  rawOfficialTotal: BigNumber;
  officialTotal: BigNumber;
  cap: BigNumber;
  selfTotal: BigNumber;
}

interface UnitDeductionItemResult {
  code: string;
  title: string;
  officialScore: BigNumber;
}

export interface UnitDeductionResult {
  items: UnitDeductionItemResult[];
  officialTotal: BigNumber;
}

/** Chỉ gồm thông tin công khai của bảng xếp hạng, không chứa điểm thành phần của đơn vị khác. */
export interface StandingRow {
  unitId: string;
  unitName: string;
  rank: number;
  totalScore: BigNumber;
  awardTitleCode: string;
  awardTitleName: string;
  awardTitlePosition: number;
  isCurrentUnit: boolean;
}

interface UnpublishedUnitResult {
  published: false;
  schoolYear: string | null;
}

export interface PublishedUnitResult {
  published: true;
  schoolYear: string;
  publishedAt: Date;
  unit: {
    id: string;
    name: string;
    rank: number;
    criteriaScore: BigNumber;
    bonusScore: BigNumber;
    deductionScore: BigNumber;
    totalScore: BigNumber;
    selfTotalScore: BigNumber;
    selfCriteriaMaxPoints: BigNumber;
    schoolCriteriaMaxPoints: BigNumber;
    awardTitle: UnitResultAwardTitle;
    councilDecision: string | null;
  };
  awardTitles: UnitResultAwardTitle[];
  criteria: UnitCriterionResult[];
  bonus: UnitBonusResult;
  deduction: UnitDeductionResult;
  standings: StandingRow[];
}

export type UnitResult = UnpublishedUnitResult | PublishedUnitResult;

interface UnitEntryRecord {
  status: RankingEntryStatus;
  officialScore: BigNumber | null;
  latestSentSelfScore: BigNumber | null;
}

const ZERO = new BigNumber(0);
const MAX_READ_ATTEMPTS = 3;

type LoadedUnitData =
  | { ok: true; result: PublishedUnitResult }
  | { ok: false; missingPart: string };

/** Đọc kết quả kỳ cả năm học mới nhất cho một Liên chi đoàn. */
export async function readUnitResult(
  db: RankingDatabase,
  unitId: string,
  units: readonly RankingUnit[],
): Promise<UnitResult> {
  const period = await findLatestPeriod(db);
  if (!period) return { published: false, schoolYear: null };
  return readUnitResultForPeriod(db, period, unitId, units);
}

/**
 * Đọc kết quả một kỳ cho trước của một Liên chi đoàn.
 * Chưa công bố hoặc đang mở lại thì trả ngay, không truy vấn hồ sơ, điểm, hạng hay xếp loại.
 * Sau mỗi lần tải chi tiết (dù đủ hay thiếu), đọc lại kỳ theo id để không trả điểm chưa công bố
 * hay báo nhầm lỗi dữ liệu nếu kỳ bị mở lại giữa lúc đọc.
 */
export async function readUnitResultForPeriod(
  db: RankingDatabase,
  initialPeriod: RankingPeriod,
  unitId: string,
  units: readonly RankingUnit[],
): Promise<UnitResult> {
  if (initialPeriod.publishedAt === null) {
    return { published: false, schoolYear: initialPeriod.schoolYear };
  }

  const unitName = units.find(({ id }) => id === unitId)?.name ?? unitId;
  let period = initialPeriod;
  let publishedAt = initialPeriod.publishedAt;

  for (let attempt = 0; attempt < MAX_READ_ATTEMPTS; attempt += 1) {
    const loaded = await tryLoadPublishedResult(db, period, publishedAt, unitId, unitName, units);
    const refreshed = await db.orm.public.EvaluationPeriod.where({ id: period.id }).first();
    if (!refreshed || refreshed.publishedAt === null) {
      return { published: false, schoolYear: refreshed?.schoolYear ?? period.schoolYear };
    }
    if (refreshed.publishedAt.getTime() === publishedAt.getTime()) {
      if (loaded.ok) return loaded.result;
      throw missingPublishedDataError(period.schoolYear, unitName, unitId, loaded.missingPart);
    }
    period = refreshed;
    publishedAt = refreshed.publishedAt;
  }

  throw new Error(
    `Kết quả xếp loại năm học ${formatSchoolYear(period.schoolYear)} liên tục thay đổi trong lúc đọc cho ${unitName} (${unitId}).`,
  );
}

async function tryLoadPublishedResult(
  db: RankingDatabase,
  period: RankingPeriod,
  publishedAt: Date,
  unitId: string,
  unitName: string,
  units: readonly RankingUnit[],
): Promise<LoadedUnitData> {
  const dossier = await db.orm.public.Dossier.where({ periodId: period.id, unitId }).first();
  if (!dossier) return { ok: false, missingPart: "hồ sơ" };

  const [criteriaSet, rankingRows, entries] = await Promise.all([
    findCriteriaSetWithContents(db, dossier.criteriaSetId),
    readPublishedRankingRows(db, dossier.criteriaSetId),
    readUnitEntries(db, dossier.id),
  ]);
  if (!criteriaSet) return { ok: false, missingPart: "bộ tiêu chí" };
  const ownResult = rankingRows.find((row) => row.dossierId === dossier.id);
  if (!ownResult) return { ok: false, missingPart: "kết quả xếp loại" };

  return {
    ok: true,
    result: assemblePublishedResult({
      schoolYear: period.schoolYear,
      publishedAt,
      unitId,
      unitName,
      units,
      criteriaSet,
      rankingRows,
      ownResult,
      entries,
    }),
  };
}

function missingPublishedDataError(
  schoolYear: string,
  unitName: string,
  unitId: string,
  missingPart: string,
): Error {
  return new Error(
    `Năm học ${formatSchoolYear(schoolYear)} đã công bố xếp loại nhưng thiếu ${missingPart} của ${unitName} (${unitId}).`,
  );
}

export function findCriteriaSetWithContents(db: RankingDatabase, criteriaSetId: string) {
  return db.orm.public.CriteriaSet
    .where({ id: criteriaSetId })
    .include("criteria", (criteria) =>
      criteria
        .orderBy((row) => row.position.asc())
        .include("sections", (sections) => sections.orderBy((row) => row.position.asc())),
    )
    .include("items", (items) => items.orderBy((row) => row.position.asc()))
    .include("awardTitles", (titles) => titles.orderBy((row) => row.position.asc()))
    .first();
}

function readPublishedRankingRows(db: RankingDatabase, criteriaSetId: string) {
  return db.orm.public.RankingResult
    .where({ criteriaSetId })
    .orderBy((row) => row.rank.asc())
    .include("dossier")
    .include("awardTitle")
    .all();
}

async function readUnitEntries(db: RankingDatabase, dossierId: string): Promise<Map<string, UnitEntryRecord>> {
  const rows = await db.orm.public.DossierEntry
    .where({ dossierId })
    .include("submissions", (submissions) =>
      submissions.orderBy((row) => row.round.desc()).include("dossierSubmission"),
    )
    .all();
  return new Map(
    rows.map(({ itemId, status, officialScore, submissions }) => {
      // Bản nháp chưa có dossierSubmission; bản rút rồi có withdrawnAt nên bỏ qua cả hai.
      const sent = submissions.find(
        ({ dossierSubmission }) => dossierSubmission !== null && dossierSubmission.withdrawnAt === null,
      );
      return [itemId, { status, officialScore, latestSentSelfScore: sent?.selfScore ?? null }];
    }),
  );
}

export type CriteriaSetWithContents = NonNullable<Awaited<ReturnType<typeof findCriteriaSetWithContents>>>;
type CriteriaSetRow = CriteriaSetWithContents;
type RankingResultRow = Awaited<ReturnType<typeof readPublishedRankingRows>>[number];

interface AssembleInput {
  schoolYear: string;
  publishedAt: Date;
  unitId: string;
  unitName: string;
  units: readonly RankingUnit[];
  criteriaSet: CriteriaSetRow;
  rankingRows: readonly RankingResultRow[];
  ownResult: RankingResultRow;
  entries: ReadonlyMap<string, UnitEntryRecord>;
}

function assemblePublishedResult(input: AssembleInput): PublishedUnitResult {
  const { schoolYear, publishedAt, unitId, unitName, units, criteriaSet, rankingRows, ownResult, entries } = input;
  const awardTitles = criteriaSet.awardTitles.map(toAwardTitle);
  const criteria = buildCriteria(criteriaSet, entries);
  const bonus = buildBonus(criteriaSet, entries, ownResult.bonusScore);
  const deduction = buildDeduction(criteriaSet.items, entries, ownResult.deductionScore);
  const criteriaSelfTotal = sumBigNumbers(criteria.flatMap((c) => (c.selfScore === null ? [] : [c.selfScore])));
  const selfCriteriaMaxPoints = sumBigNumbers(criteria.map((c) => c.selfMaxPoints));
  const schoolCriteriaMaxPoints = sumBigNumbers(criteria.map((c) => c.maxPoints)).minus(selfCriteriaMaxPoints);

  return {
    published: true,
    schoolYear,
    publishedAt,
    unit: {
      id: unitId,
      name: unitName,
      rank: ownResult.rank,
      criteriaScore: ownResult.criteriaScore,
      bonusScore: ownResult.bonusScore,
      deductionScore: ownResult.deductionScore,
      totalScore: ownResult.totalScore,
      selfTotalScore: criteriaSelfTotal.plus(bonus.selfTotal),
      selfCriteriaMaxPoints,
      schoolCriteriaMaxPoints,
      awardTitle: toAwardTitle(ownResult.awardTitle),
      councilDecision: ownResult.councilDecision,
    },
    awardTitles,
    criteria,
    bonus,
    deduction,
    standings: buildStandings(units, rankingRows, unitId),
  };
}

function toAwardTitle(title: CriteriaSetRow["awardTitles"][number]): UnitResultAwardTitle {
  return {
    code: title.code,
    name: title.name,
    position: title.position,
    minTotalScore: title.minTotalScore,
    quotaPercent: title.quotaPercent,
    quotaRounding: title.quotaRounding,
    tieBreakers: [...title.tieBreakers],
  };
}

function buildCriteria(
  criteriaSet: CriteriaSetRow,
  entries: ReadonlyMap<string, UnitEntryRecord>,
): UnitCriterionResult[] {
  const conditionItems = criteriaSet.items.filter(({ kind }) => kind === "condition");
  return criteriaSet.criteria.map((criterion) => {
    const conditions = criterion.sections.flatMap((section) =>
      conditionItems
        .filter((item) => item.sectionId === section.id)
        .map((item) => toConditionResult(item, entries.get(item.id))),
    );
    const declarable = conditions.filter((item) => item.requiresDeclaration);
    return {
      code: criterion.code,
      number: formatDisplayNumber(criterion.code),
      title: criterion.title,
      maxPoints: sumBigNumbers(conditions.map((c) => c.maxPoints)),
      officialScore: sumBigNumbers(conditions.map((c) => c.officialScore)),
      selfScore: declarable.length > 0 ? sumBigNumbers(declarable.map((c) => c.selfScore!)) : null,
      selfMaxPoints: sumBigNumbers(declarable.map((c) => c.maxPoints)),
      conditions,
    };
  });
}

function toConditionResult(
  item: CriteriaSetRow["items"][number],
  entry: UnitEntryRecord | undefined,
): UnitConditionResult {
  return {
    code: item.code,
    number: formatDisplayNumber(item.code),
    title: item.title,
    maxPoints: item.maxPoints!,
    requiresDeclaration: item.requiresDeclaration,
    officialScore: officialScoreOf(entry),
    selfScore: selfScoreOf(item.requiresDeclaration, entry),
  };
}

function buildBonus(
  criteriaSet: CriteriaSetRow,
  entries: ReadonlyMap<string, UnitEntryRecord>,
  savedBonusScore: BigNumber,
): UnitBonusResult {
  const items: UnitBonusItemResult[] = criteriaSet.items
    .filter(({ kind }) => kind === "bonus")
    .map((item) => {
      const entry = entries.get(item.id);
      return {
        code: item.code,
        number: formatDisplayNumber(item.code),
        title: item.title,
        maxPoints: item.maxPoints!,
        requiresDeclaration: item.requiresDeclaration,
        officialScore: officialScoreOf(entry),
        selfScore: selfScoreOf(item.requiresDeclaration, entry),
      };
    });
  const rawSelfTotal = sumBigNumbers(items.flatMap((item) => (item.selfScore === null ? [] : [item.selfScore])));
  return {
    items,
    rawOfficialTotal: sumBigNumbers(items.map((item) => item.officialScore)),
    officialTotal: savedBonusScore,
    cap: criteriaSet.bonusCap,
    selfTotal: BigNumber.min(rawSelfTotal, criteriaSet.bonusCap),
  };
}

function buildDeduction(
  items: CriteriaSetRow["items"],
  entries: ReadonlyMap<string, UnitEntryRecord>,
  savedDeductionScore: BigNumber,
): UnitDeductionResult {
  const deductionItems: UnitDeductionItemResult[] = items
    .filter(({ kind }) => kind === "deduction")
    .map((item) => ({
      code: item.code,
      title: item.title,
      officialScore: officialScoreOf(entries.get(item.id)),
    }));
  return { items: deductionItems, officialTotal: savedDeductionScore };
}

function buildStandings(
  units: readonly RankingUnit[],
  rankingRows: readonly RankingResultRow[],
  currentUnitId: string,
): StandingRow[] {
  const rowByUnitId = new Map(rankingRows.map((row) => [row.dossier.unitId, row]));
  const unitIndex = new Map(units.map(({ id }, index) => [id, index]));
  return units
    .flatMap((unit) => {
      const row = rowByUnitId.get(unit.id);
      if (!row) return [];
      return [{
        unitId: unit.id,
        unitName: unit.name,
        rank: row.rank,
        totalScore: row.totalScore,
        awardTitleCode: row.awardTitle.code,
        awardTitleName: row.awardTitle.name,
        awardTitlePosition: row.awardTitle.position,
        isCurrentUnit: unit.id === currentUnitId,
      }];
    })
    .sort((a, b) =>
      (a.rank - b.rank)
      || (b.totalScore.comparedTo(a.totalScore) ?? 0)
      || (unitIndex.get(a.unitId)! - unitIndex.get(b.unitId)!));
}

function officialScoreOf(entry: UnitEntryRecord | undefined): BigNumber {
  return hasOfficialScore(entry) ? entry.officialScore : ZERO;
}

function selfScoreOf(requiresDeclaration: boolean, entry: UnitEntryRecord | undefined): BigNumber | null {
  return requiresDeclaration ? (entry?.latestSentSelfScore ?? ZERO) : null;
}

function sumBigNumbers(values: readonly BigNumber[]): BigNumber {
  return values.reduce((sum, value) => sum.plus(value), ZERO);
}
