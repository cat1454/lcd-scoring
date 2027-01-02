import type { BigNumber } from "@prisma/orm-postgres/runtime";

import type { db as appDb } from "@/prisma/db";

import {
  type BoardAwardTitle,
  type BoardEntry,
  buildRankingBoard,
  type RankingBoard,
  type RankingEntryStatus,
  type RankingPeriod,
  type RankingUnit,
  type SavedRankingResult,
} from "./board-state";

export type RankingDatabase = Pick<typeof appDb, "orm">;

export interface DossierRef {
  id: string;
  unitId: string;
  criteriaSetId: string;
}

export interface EntryRow {
  id: string;
  dossierId: string;
  itemId: string;
  status: RankingEntryStatus;
  officialScore: BigNumber | null;
}

export interface LoadedAwardTitle extends BoardAwardTitle {
  id: string;
}

export interface LoadedRanking {
  board: RankingBoard;
  awardTitles: LoadedAwardTitle[];
  dossierIdByUnitId: Map<string, string>;
}

/**
 * Đọc bảng xếp loại của kỳ cả năm học mới nhất; trả null khi chưa có kỳ hoặc chưa chốt bộ tiêu chí.
 * Đã có hồ sơ thì theo bộ tiêu chí của các hồ sơ đó; chưa có thì theo bản chốt mới nhất.
 */
export async function readRankingBoard(
  db: RankingDatabase,
  units: readonly RankingUnit[],
): Promise<RankingBoard | null> {
  const period = await findLatestPeriod(db);
  if (!period) return null;
  const dossiers = await db.orm.public.Dossier.where({ periodId: period.id }).orderBy((row) => row.id.asc()).all();
  return (await loadRankingForPeriod(db, period, dossiers, units))?.board ?? null;
}

export function findLatestPeriod(db: RankingDatabase) {
  return db.orm.public.EvaluationPeriod.where({ term: "full_year" })
    .orderBy((row) => row.schoolYear.desc())
    .first();
}

export async function loadRankingForPeriod(
  db: RankingDatabase,
  period: RankingPeriod,
  dossiers: readonly DossierRef[],
  units: readonly RankingUnit[],
  preloadedEntries?: readonly EntryRow[],
): Promise<LoadedRanking | null> {
  const criteriaSet = await findCriteriaSet(db, period.id, dossiers[0]?.criteriaSetId);
  if (!criteriaSet) return null;

  const awardTitles: LoadedAwardTitle[] = criteriaSet.awardTitles.map((title) => ({
    id: title.id,
    code: title.code,
    name: title.name,
    position: title.position,
    minTotalScore: title.minTotalScore,
    quotaPercent: title.quotaPercent,
    quotaRounding: title.quotaRounding,
    tieBreakers: [...title.tieBreakers],
  }));
  const isPublished = period.publishedAt !== null;
  const savedResults = isPublished ? await readSavedResults(db, criteriaSet.id) : [];
  const entries = isPublished ? [] : await readBoardEntries(db, dossiers, preloadedEntries);
  const board = buildRankingBoard({
    period: { id: period.id, schoolYear: period.schoolYear, publishedAt: period.publishedAt },
    criteriaSet: { id: criteriaSet.id, version: criteriaSet.version, bonusCap: criteriaSet.bonusCap },
    awardTitles,
    items: criteriaSet.items.map(({ id, code, title, kind, requiresDeclaration }) => ({
      id, code, title, kind, requiresDeclaration,
    })),
    units,
    entries,
    savedResults,
  });
  return {
    board,
    awardTitles,
    dossierIdByUnitId: new Map(dossiers.map(({ id, unitId }) => [unitId, id])),
  };
}

function findCriteriaSet(db: RankingDatabase, periodId: string, dossierCriteriaSetId?: string) {
  const base = db.orm.public.CriteriaSet
    .where((set) => set.finalizedAt.isNotNull())
    .include("items", (items) => items.orderBy((row) => row.position.asc()))
    .include("awardTitles", (titles) => titles.orderBy((row) => row.position.asc()));
  return dossierCriteriaSetId
    ? base.where({ id: dossierCriteriaSetId }).first()
    : base.where({ periodId }).orderBy((set) => set.version.desc()).first();
}

async function readSavedResults(db: RankingDatabase, criteriaSetId: string): Promise<SavedRankingResult[]> {
  const rows = await db.orm.public.RankingResult
    .where({ criteriaSetId })
    .orderBy((row) => row.rank.asc())
    .include("dossier")
    .include("awardTitle")
    .all();
  return rows.map((row) => ({
    unitId: row.dossier.unitId,
    criteriaScore: row.criteriaScore,
    bonusScore: row.bonusScore,
    deductionScore: row.deductionScore,
    totalScore: row.totalScore,
    rank: row.rank,
    titleCode: row.awardTitle.code,
    councilDecision: row.councilDecision,
  }));
}

async function readBoardEntries(
  db: RankingDatabase,
  dossiers: readonly DossierRef[],
  preloadedEntries?: readonly EntryRow[],
): Promise<BoardEntry[]> {
  if (dossiers.length === 0) return [];
  const dossierIds = dossiers.map(({ id }) => id);
  const unitIdByDossier = new Map(dossiers.map(({ id, unitId }) => [id, unitId]));
  const entryRows = preloadedEntries ?? await db.orm.public.DossierEntry
    .where((row) => row.dossierId.in(dossierIds))
    .select("id", "dossierId", "itemId", "status", "officialScore")
    .all();
  const submittedIds = await findActiveSubmittedEntryIds(db, dossierIds);
  return entryRows.map((entry) => ({
    unitId: unitIdByDossier.get(entry.dossierId)!,
    itemId: entry.itemId,
    status: entry.status,
    officialScore: entry.officialScore,
    isSubmittedByUnit: submittedIds.has(entry.id),
  }));
}

async function findActiveSubmittedEntryIds(db: RankingDatabase, dossierIds: readonly string[]): Promise<Set<string>> {
  const sendings = await db.orm.public.DossierSubmission
    .where((row) => row.dossierId.in(dossierIds))
    .where((row) => row.withdrawnAt.isNull())
    .select("id")
    .all();
  if (sendings.length === 0) return new Set();
  const rows = await db.orm.public.EntrySubmission
    .where((row) => row.dossierSubmissionId.in(sendings.map(({ id }) => id)))
    .select("entryId")
    .all();
  return new Set(rows.map(({ entryId }) => entryId));
}
