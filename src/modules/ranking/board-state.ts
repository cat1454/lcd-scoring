import { BigNumber } from "@prisma/orm-postgres/runtime";

import { type AwardTitleRule, type CouncilCase, rankUnits } from "./rank-units";
import { computeTotalScore } from "./total-score";

export type RankingEntryStatus =
  | "not_submitted"
  | "awaiting_score"
  | "submitted"
  | "needs_supplement"
  | "scored"
  | "approved"
  | "locked";

export interface RankingUnit {
  id: string;
  name: string;
}

export interface RankingPeriod {
  id: string;
  schoolYear: string;
  publishedAt: Date | null;
}

export interface RankingCriteriaSet {
  id: string;
  version: number;
  bonusCap: BigNumber;
}

export interface RankingAwardTitle {
  code: string;
  name: string;
  position: number;
  minTotalScore: BigNumber | null;
  quotaPercent: BigNumber | null;
}

export interface MissingItem {
  code: string;
  title: string;
  kind: "condition" | "bonus";
}

export interface UnitMissing {
  unitId: string;
  unitName: string;
  items: MissingItem[];
}

export interface RankingRow {
  unitId: string;
  unitName: string;
  criteriaScore: BigNumber;
  bonusScore: BigNumber;
  deductionScore: BigNumber;
  totalScore: BigNumber;
  rank: number | null;
  titleCode: string | null;
  councilDecision: string | null;
}

export interface RankingBoard {
  period: RankingPeriod;
  criteriaSet: RankingCriteriaSet;
  awardTitles: RankingAwardTitle[];
  missing: UnitMissing[];
  rows: RankingRow[];
  councilCase: CouncilCase | null;
  version: string;
}

export interface BoardItem {
  id: string;
  code: string;
  title: string;
  kind: "condition" | "bonus" | "deduction";
  requiresDeclaration: boolean;
}

export interface BoardEntry {
  unitId: string;
  itemId: string;
  status: RankingEntryStatus;
  officialScore: BigNumber | null;
  /** Liên chi đoàn đã nộp mục này trong một lần gửi chưa rút. */
  isSubmittedByUnit: boolean;
}

export interface BoardAwardTitle extends AwardTitleRule {
  name: string;
}

export interface SavedRankingResult {
  unitId: string;
  criteriaScore: BigNumber;
  bonusScore: BigNumber;
  deductionScore: BigNumber;
  totalScore: BigNumber;
  rank: number;
  titleCode: string;
  councilDecision: string | null;
}

export interface RankingBoardInput {
  period: RankingPeriod;
  criteriaSet: RankingCriteriaSet;
  awardTitles: readonly BoardAwardTitle[];
  items: readonly BoardItem[];
  units: readonly RankingUnit[];
  entries: readonly BoardEntry[];
  savedResults: readonly SavedRankingResult[];
}

const OFFICIAL_STATUSES = new Set<RankingEntryStatus>(["scored", "approved", "locked"]);

/** Điểm chỉ được tính là chính thức khi đã có giá trị và ở trạng thái đã chấm, đã duyệt hoặc đã khóa. */
export function hasOfficialScore(
  entry: { status: RankingEntryStatus; officialScore: BigNumber | null } | undefined,
): entry is { status: RankingEntryStatus; officialScore: BigNumber } {
  return entry !== undefined && entry.officialScore !== null && OFFICIAL_STATUSES.has(entry.status);
}

/** Chuỗi phiên bản ổn định từ điểm thành phần của mọi đơn vị để phát hiện điểm đổi sau lúc mở màn. */
export function computeBoardVersion(
  periodId: string,
  criteriaSetId: string,
  rows: readonly Pick<RankingRow, "unitId" | "criteriaScore" | "bonusScore" | "deductionScore" | "totalScore">[],
): string {
  const parts = [...rows]
    .sort((a, b) => (a.unitId < b.unitId ? -1 : a.unitId > b.unitId ? 1 : 0))
    .map((row) => [
      row.unitId,
      row.criteriaScore.toFixed(),
      row.bonusScore.toFixed(),
      row.deductionScore.toFixed(),
      row.totalScore.toFixed(),
    ]);
  return JSON.stringify([periodId, criteriaSetId, parts]);
}

/**
 * Dựng trạng thái bảng xếp loại từ dữ liệu đã đọc.
 * Đã công bố thì lấy nguyên RankingResult đã lưu; chưa công bố mà còn thiếu điểm thì không đưa ra hạng tạm.
 */
export function buildRankingBoard(input: RankingBoardInput): RankingBoard {
  const sortedTitles = [...input.awardTitles].sort((a, b) => a.position - b.position);
  const awardTitles: RankingAwardTitle[] = sortedTitles.map(({ code, name, position, minTotalScore, quotaPercent }) => ({
    code, name, position, minTotalScore, quotaPercent,
  }));

  if (input.period.publishedAt !== null) {
    const rows = buildPublishedRows(input.units, input.savedResults);
    const version = computeBoardVersion(input.period.id, input.criteriaSet.id, rows);
    return { period: input.period, criteriaSet: input.criteriaSet, awardTitles, missing: [], rows, councilCase: null, version };
  }

  const entryMap = groupEntriesByUnit(input.entries);
  const missing: UnitMissing[] = [];
  const scoredRows: RankingRow[] = [];
  for (const unit of input.units) {
    const unitEntries = entryMap.get(unit.id) ?? new Map<string, BoardEntry>();
    const unitMissing = findUnitMissing(input.items, unitEntries);
    if (unitMissing.length > 0) missing.push({ unitId: unit.id, unitName: unit.name, items: unitMissing });
    const totals = computeUnitScores(input.items, unitEntries, input.criteriaSet.bonusCap);
    scoredRows.push({ unitId: unit.id, unitName: unit.name, ...totals, rank: null, titleCode: null, councilDecision: null });
  }

  const { rows, councilCase } = finalizeDraftRows(scoredRows, sortedTitles, missing.length > 0);
  const version = computeBoardVersion(input.period.id, input.criteriaSet.id, rows);
  return { period: input.period, criteriaSet: input.criteriaSet, awardTitles, missing, rows, councilCase, version };
}

function buildPublishedRows(units: readonly RankingUnit[], savedResults: readonly SavedRankingResult[]): RankingRow[] {
  const resultByUnit = new Map(savedResults.map((result) => [result.unitId, result]));
  const unitIndex = new Map(units.map(({ id }, index) => [id, index]));
  return units
    .flatMap((unit) => {
      const saved = resultByUnit.get(unit.id);
      if (!saved) return [];
      return [{
        unitId: unit.id,
        unitName: unit.name,
        criteriaScore: saved.criteriaScore,
        bonusScore: saved.bonusScore,
        deductionScore: saved.deductionScore,
        totalScore: saved.totalScore,
        rank: saved.rank,
        titleCode: saved.titleCode,
        councilDecision: saved.councilDecision,
      }];
    })
    .sort((a, b) =>
      (a.rank! - b.rank!)
      || (b.totalScore.comparedTo(a.totalScore) ?? 0)
      || (unitIndex.get(a.unitId)! - unitIndex.get(b.unitId)!));
}

function groupEntriesByUnit(entries: readonly BoardEntry[]): Map<string, Map<string, BoardEntry>> {
  const byUnit = new Map<string, Map<string, BoardEntry>>();
  for (const entry of entries) {
    let unitEntries = byUnit.get(entry.unitId);
    if (!unitEntries) {
      unitEntries = new Map<string, BoardEntry>();
      byUnit.set(entry.unitId, unitEntries);
    }
    unitEntries.set(entry.itemId, entry);
  }
  return byUnit;
}

function findUnitMissing(items: readonly BoardItem[], unitEntries: ReadonlyMap<string, BoardEntry>): MissingItem[] {
  const missing: MissingItem[] = [];
  for (const item of items) {
    if (item.kind === "deduction") continue;
    const entry = unitEntries.get(item.id);
    if (hasOfficialScore(entry)) continue;
    if (item.kind === "condition" || (item.requiresDeclaration && entry?.isSubmittedByUnit)) {
      missing.push({ code: item.code, title: item.title, kind: item.kind });
    }
  }
  return missing;
}

function computeUnitScores(
  items: readonly BoardItem[],
  unitEntries: ReadonlyMap<string, BoardEntry>,
  bonusCap: BigNumber,
) {
  const criteria: BigNumber[] = [];
  const bonuses: BigNumber[] = [];
  const deductions: BigNumber[] = [];
  for (const item of items) {
    const entry = unitEntries.get(item.id);
    if (!hasOfficialScore(entry)) continue;
    if (item.kind === "condition") criteria.push(entry.officialScore);
    else if (item.kind === "bonus") bonuses.push(entry.officialScore);
    else deductions.push(entry.officialScore);
  }
  return computeTotalScore({ criteria, bonuses, deductions, bonusCap });
}

function finalizeDraftRows(
  scoredRows: readonly RankingRow[],
  awardTitles: readonly BoardAwardTitle[],
  hasMissing: boolean,
): { rows: RankingRow[]; councilCase: CouncilCase | null } {
  // Số suất phụ thuộc mọi đơn vị đạt mốc nên còn thiếu một mục cũng không đưa ra hạng tạm.
  if (hasMissing) {
    const rows = [...scoredRows].sort((a, b) => b.totalScore.comparedTo(a.totalScore) ?? 0);
    return { rows, councilCase: null };
  }
  const outcome = rankUnits(scoredRows, awardTitles);
  const rowByUnit = new Map(scoredRows.map((row) => [row.unitId, row]));
  const rows = outcome.results.map(({ unitId, rank, titleCode }) => ({
    ...rowByUnit.get(unitId)!,
    rank,
    titleCode,
    councilDecision: null,
  }));
  return { rows, councilCase: outcome.councilCase };
}
