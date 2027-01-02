import { BigNumber } from "@prisma/orm-postgres/runtime";

import { hasOfficialScore, type RankingEntryStatus, type RankingPeriod, type RankingUnit } from "../board-state";
import { formatSchoolYear, getAwardTitleTone } from "../format";
import type { RankingDatabase } from "../ranking-board";
import { formatDisplayNumber } from "../unit-result/format";
import {
  type CriteriaSetWithContents,
  findCriteriaSetWithContents,
  type PublishedUnitResult,
  readUnitResultForPeriod,
} from "../unit-result/read-unit-result";
import type { AwardBadgeTone } from "../view-types";
import { buildCriteriaSetView, type HistoryCriteriaSetView } from "./criteria-set-view";
import { type HistoryTab, type RawHistoryQuery, resolveHistoryQuery } from "./query-params";

export type HistoryPeriodSummary = RankingPeriod;

interface HistoryStandingRow {
  unitId: string;
  unitName: string;
  rank: number;
  criteriaScore: BigNumber;
  bonusScore: BigNumber;
  deductionScore: BigNumber;
  totalScore: BigNumber;
  awardTitleName: string;
  awardTitleTone: AwardBadgeTone;
  councilDecision: string | null;
}

interface HistoryCriterionColumn {
  code: string;
  number: string;
  title: string;
  maxPoints: BigNumber;
}

interface HistoryUnitScoreRow {
  unitId: string;
  unitName: string;
  rank: number;
  criterionScores: Record<string, BigNumber>;
  bonusScore: BigNumber;
  deductionScore: BigNumber;
  totalScore: BigNumber;
}

export type HistoryUnitTimelineRow =
  | { schoolYear: string; published: false }
  | { schoolYear: string; published: true; hasResult: false }
  | {
    schoolYear: string;
    published: true;
    hasResult: true;
    rank: number;
    totalScore: BigNumber;
    awardTitleName: string;
    awardTitleTone: AwardBadgeTone;
  };

export type HistoryYearScores =
  | { published: false }
  | {
    published: true;
    publishedAt: Date;
    standings: HistoryStandingRow[];
    matrix: { columns: HistoryCriterionColumn[]; rows: HistoryUnitScoreRow[] } | null;
    unitDetail: PublishedUnitResult | null;
  };

interface HistoryData {
  periods: HistoryPeriodSummary[];
  selectedPeriod: HistoryPeriodSummary | null;
  tab: HistoryTab;
  selectedUnitId: string | null;
  detailUnitId: string | null;
  units: RankingUnit[];
  criteriaSet: HistoryCriteriaSetView | null;
  yearScores: HistoryYearScores;
  timeline: HistoryUnitTimelineRow[];
}

const ZERO = new BigNumber(0);
const MAX_READ_ATTEMPTS = 3;

type LoadAttemptResult =
  | { ok: true; data: HistoryData }
  | { ok: false; error: unknown };

/**
 * Đọc dữ liệu màn Lịch sử theo năm. Năm chưa công bố hoặc đang mở lại không truy vấn điểm, hạng hay xếp loại.
 * Sau mỗi lần tải (kể cả khi lỗi giữa chừng), đọc lại danh sách kỳ để không trả số liệu trộn
 * hay ném nhầm lỗi thiếu dữ liệu nếu kỳ bị mở lại đúng lúc đang đọc.
 */
export async function readHistoryData(
  db: RankingDatabase,
  rawQuery: RawHistoryQuery,
  units: readonly RankingUnit[],
): Promise<HistoryData> {
  let periods = await readFullYearPeriods(db);
  if (periods.length === 0) return loadHistoryAttempt(db, periods, rawQuery, units);

  for (let attempt = 0; attempt < MAX_READ_ATTEMPTS; attempt += 1) {
    const outcome = await attemptLoadHistory(db, periods, rawQuery, units);
    const refreshed = await readFullYearPeriods(db);
    if (hasSamePeriodsSnapshot(periods, refreshed)) {
      if (!outcome.ok) throw outcome.error;
      return outcome.data;
    }
    periods = refreshed;
  }

  throw new Error("Kết quả xếp loại liên tục thay đổi trong lúc đọc lịch sử theo năm.");
}

async function readFullYearPeriods(db: RankingDatabase): Promise<HistoryPeriodSummary[]> {
  const rows = await db.orm.public.EvaluationPeriod.where({ term: "full_year" })
    .orderBy((row) => row.schoolYear.desc())
    .all();
  return rows.map(({ id, schoolYear, publishedAt }) => ({ id, schoolYear, publishedAt }));
}

function hasSamePeriodsSnapshot(
  before: readonly HistoryPeriodSummary[],
  after: readonly HistoryPeriodSummary[],
): boolean {
  if (before.length !== after.length) return false;
  return before.every((period, index) => {
    const other = after[index];
    return period.id === other.id
      && period.schoolYear === other.schoolYear
      && (period.publishedAt?.getTime() ?? null) === (other.publishedAt?.getTime() ?? null);
  });
}

async function attemptLoadHistory(
  db: RankingDatabase,
  periods: readonly HistoryPeriodSummary[],
  rawQuery: RawHistoryQuery,
  units: readonly RankingUnit[],
): Promise<LoadAttemptResult> {
  try {
    return { ok: true, data: await loadHistoryAttempt(db, periods, rawQuery, units) };
  } catch (error) {
    return { ok: false, error };
  }
}

async function loadHistoryAttempt(
  db: RankingDatabase,
  periods: readonly HistoryPeriodSummary[],
  rawQuery: RawHistoryQuery,
  units: readonly RankingUnit[],
): Promise<HistoryData> {
  const query = resolveHistoryQuery(rawQuery, periods.map((p) => p.schoolYear), units.map((u) => u.id));
  const selectedPeriod = periods.find((p) => p.schoolYear === query.schoolYear) ?? null;

  if (!selectedPeriod) {
    return {
      periods: [...periods], selectedPeriod: null, tab: query.tab, selectedUnitId: query.unitId,
      detailUnitId: null, units: [...units], criteriaSet: null, yearScores: { published: false }, timeline: [],
    };
  }

  const criteriaSet = await findPeriodCriteriaSet(db, selectedPeriod.id);
  const criteriaSetView = criteriaSet ? buildCriteriaSetView(criteriaSet) : null;
  const [{ yearScores, validDetailUnitId }, timeline] = await Promise.all([
    readYearScores(db, selectedPeriod, criteriaSet, query.tab, query.detailUnitId, units),
    readUnitTimeline(db, periods, query.unitId),
  ]);

  return {
    periods: [...periods],
    selectedPeriod,
    tab: query.tab,
    selectedUnitId: query.unitId,
    detailUnitId: validDetailUnitId,
    units: [...units],
    criteriaSet: criteriaSetView,
    yearScores,
    timeline,
  };
}

/** Ưu tiên đúng phiên bản bộ tiêu chí mà các hồ sơ của năm đó đã dùng. */
async function findPeriodCriteriaSet(
  db: RankingDatabase,
  periodId: string,
): Promise<CriteriaSetWithContents | null> {
  const firstDossier = await db.orm.public.Dossier
    .where({ periodId })
    .orderBy((row) => row.id.asc())
    .select("criteriaSetId")
    .first();
  const criteriaSetId = firstDossier?.criteriaSetId
    ?? (await db.orm.public.CriteriaSet
      .where({ periodId })
      .where((set) => set.finalizedAt.isNotNull())
      .orderBy((set) => set.version.desc())
      .select("id")
      .first())?.id;
  if (!criteriaSetId) return null;
  return findCriteriaSetWithContents(db, criteriaSetId);
}

async function readYearScores(
  db: RankingDatabase,
  period: HistoryPeriodSummary,
  criteriaSet: CriteriaSetWithContents | null,
  tab: HistoryTab,
  detailUnitId: string | null,
  units: readonly RankingUnit[],
): Promise<{ yearScores: HistoryYearScores; validDetailUnitId: string | null }> {
  if (period.publishedAt === null) {
    return { yearScores: { published: false }, validDetailUnitId: null };
  }
  if (!criteriaSet) {
    throw new Error(`Năm học ${formatSchoolYear(period.schoolYear)} đã công bố xếp loại nhưng thiếu bộ tiêu chí.`);
  }

  const rankingRows = await readSavedRankingRows(db, criteriaSet.id);
  const unitNameById = await resolveUnitNames(db, units, rankingRows.map((row) => row.dossier.unitId));
  const sortedRows = sortRankingRows(rankingRows, units);
  const standings = sortedRows.map((row) => toStandingRow(row, unitNameById));

  if (tab !== "diem") {
    return {
      yearScores: { published: true, publishedAt: period.publishedAt, standings, matrix: null, unitDetail: null },
      validDetailUnitId: null,
    };
  }

  const matrix = await readScoreMatrix(db, criteriaSet, sortedRows, unitNameById);
  const hasDetailUnit = detailUnitId !== null && standings.some((row) => row.unitId === detailUnitId);
  const validDetailUnitId = hasDetailUnit ? detailUnitId : null;
  const rawDetail = validDetailUnitId
    ? await readUnitResultForPeriod(db, period, validDetailUnitId, units)
    : null;
  const unitDetail = rawDetail?.published ? rawDetail : null;

  return {
    yearScores: { published: true, publishedAt: period.publishedAt, standings, matrix, unitDetail },
    validDetailUnitId,
  };
}

function readSavedRankingRows(db: RankingDatabase, criteriaSetId: string) {
  return db.orm.public.RankingResult
    .where({ criteriaSetId })
    .orderBy((row) => row.rank.asc())
    .include("dossier")
    .include("awardTitle")
    .all();
}

type SavedRankingRow = Awaited<ReturnType<typeof readSavedRankingRows>>[number];

async function resolveUnitNames(
  db: RankingDatabase,
  units: readonly RankingUnit[],
  unitIds: readonly string[],
): Promise<Map<string, string>> {
  const names = new Map(units.map(({ id, name }) => [id, name]));
  const missingIds = [...new Set(unitIds.filter((id) => !names.has(id)))];
  if (missingIds.length === 0) return names;
  const dbUnits = await db.orm.public.Unit.where((row) => row.id.in(missingIds)).select("id", "name").all();
  for (const unit of dbUnits) names.set(unit.id, unit.name);
  return names;
}

function sortRankingRows(
  rows: readonly SavedRankingRow[],
  units: readonly RankingUnit[],
): SavedRankingRow[] {
  const unitOrder = new Map(units.map(({ id }, index) => [id, index]));
  return [...rows].sort((a, b) =>
    (a.rank - b.rank)
    || (b.totalScore.comparedTo(a.totalScore) ?? 0)
    || ((unitOrder.get(a.dossier.unitId) ?? Number.MAX_SAFE_INTEGER)
      - (unitOrder.get(b.dossier.unitId) ?? Number.MAX_SAFE_INTEGER))
    || a.dossier.unitId.localeCompare(b.dossier.unitId));
}

function toStandingRow(
  row: SavedRankingRow,
  unitNameById: ReadonlyMap<string, string>,
): HistoryStandingRow {
  return {
    unitId: row.dossier.unitId,
    unitName: unitNameById.get(row.dossier.unitId) ?? row.dossier.unitId,
    rank: row.rank,
    criteriaScore: row.criteriaScore,
    bonusScore: row.bonusScore,
    deductionScore: row.deductionScore,
    totalScore: row.totalScore,
    awardTitleName: row.awardTitle.name,
    awardTitleTone: getAwardTitleTone(row.awardTitle),
    councilDecision: row.councilDecision,
  };
}

async function readScoreMatrix(
  db: RankingDatabase,
  criteriaSet: CriteriaSetWithContents,
  rankingRows: readonly SavedRankingRow[],
  unitNameById: ReadonlyMap<string, string>,
): Promise<{ columns: HistoryCriterionColumn[]; rows: HistoryUnitScoreRow[] }> {
  const { columns, criterionByItemId } = indexCriteriaColumns(criteriaSet);
  const dossierIds = rankingRows.map((row) => row.dossierId);
  const entries = dossierIds.length === 0
    ? []
    : await db.orm.public.DossierEntry
      .where((row) => row.dossierId.in(dossierIds))
      .select("dossierId", "itemId", "status", "officialScore")
      .all();
  const scoresByDossier = sumScoresByCriterion(entries, criterionByItemId);

  const rows: HistoryUnitScoreRow[] = rankingRows.map((row) => {
    const bucket = scoresByDossier.get(row.dossierId);
    const criterionScores = Object.fromEntries(
      columns.map((column) => [column.code, bucket?.get(column.code) ?? ZERO]),
    );
    return {
      unitId: row.dossier.unitId,
      unitName: unitNameById.get(row.dossier.unitId) ?? row.dossier.unitId,
      rank: row.rank,
      criterionScores,
      bonusScore: row.bonusScore,
      deductionScore: row.deductionScore,
      totalScore: row.totalScore,
    };
  });
  return { columns, rows };
}

function indexCriteriaColumns(criteriaSet: CriteriaSetWithContents) {
  const conditionItems = criteriaSet.items.filter(({ kind }) => kind === "condition");
  const criterionByItemId = new Map<string, string>();
  const columns: HistoryCriterionColumn[] = criteriaSet.criteria.map((criterion) => {
    const sectionIds = new Set(criterion.sections.map(({ id }) => id));
    const items = conditionItems.filter((item) => item.sectionId !== null && sectionIds.has(item.sectionId));
    for (const item of items) criterionByItemId.set(item.id, criterion.code);
    return {
      code: criterion.code,
      number: formatDisplayNumber(criterion.code),
      title: criterion.title,
      maxPoints: sumPoints(items.map((item) => item.maxPoints!)),
    };
  });
  return { columns, criterionByItemId };
}

function sumScoresByCriterion(
  entries: readonly {
    dossierId: string;
    itemId: string;
    status: RankingEntryStatus;
    officialScore: BigNumber | null;
  }[],
  criterionByItemId: ReadonlyMap<string, string>,
): Map<string, Map<string, BigNumber>> {
  const byDossier = new Map<string, Map<string, BigNumber>>();
  for (const entry of entries) {
    if (!hasOfficialScore(entry)) continue;
    const criterionCode = criterionByItemId.get(entry.itemId);
    if (!criterionCode) continue;
    let bucket = byDossier.get(entry.dossierId);
    if (!bucket) {
      bucket = new Map<string, BigNumber>();
      byDossier.set(entry.dossierId, bucket);
    }
    bucket.set(criterionCode, (bucket.get(criterionCode) ?? ZERO).plus(entry.officialScore));
  }
  return byDossier;
}

/** Chỉ truy vấn hồ sơ và kết quả của những năm đã công bố; năm chưa công bố trả ngay không có điểm. */
async function readUnitTimeline(
  db: RankingDatabase,
  periods: readonly HistoryPeriodSummary[],
  unitId: string | null,
): Promise<HistoryUnitTimelineRow[]> {
  const chronological = [...periods].reverse();
  const publishedPeriodIds = chronological.filter((p) => p.publishedAt !== null).map((p) => p.id);
  const resultByPeriodId = unitId && publishedPeriodIds.length > 0
    ? await loadUnitResultsByPeriod(db, unitId, publishedPeriodIds)
    : new Map<string, TimelineResult>();

  return chronological.map((period) => {
    if (period.publishedAt === null) return { schoolYear: period.schoolYear, published: false };
    const found = resultByPeriodId.get(period.id);
    if (!found) return { schoolYear: period.schoolYear, published: true, hasResult: false };
    return { schoolYear: period.schoolYear, published: true, hasResult: true, ...found };
  });
}

interface TimelineResult {
  rank: number;
  totalScore: BigNumber;
  awardTitleName: string;
  awardTitleTone: AwardBadgeTone;
}

async function loadUnitResultsByPeriod(
  db: RankingDatabase,
  unitId: string,
  publishedPeriodIds: readonly string[],
): Promise<Map<string, TimelineResult>> {
  const byPeriod = new Map<string, TimelineResult>();
  const dossiers = await db.orm.public.Dossier
    .where({ unitId })
    .where((row) => row.periodId.in(publishedPeriodIds))
    .select("id", "periodId")
    .all();
  if (dossiers.length === 0) return byPeriod;

  const periodByDossierId = new Map(dossiers.map(({ id, periodId }) => [id, periodId]));
  const results = await db.orm.public.RankingResult
    .where((row) => row.dossierId.in(dossiers.map(({ id }) => id)))
    .include("awardTitle")
    .all();
  for (const result of results) {
    const periodId = periodByDossierId.get(result.dossierId);
    if (!periodId) continue;
    byPeriod.set(periodId, {
      rank: result.rank,
      totalScore: result.totalScore,
      awardTitleName: result.awardTitle.name,
      awardTitleTone: getAwardTitleTone(result.awardTitle),
    });
  }
  return byPeriod;
}

function sumPoints(values: readonly BigNumber[]): BigNumber {
  return values.reduce((sum, value) => sum.plus(value), ZERO);
}
