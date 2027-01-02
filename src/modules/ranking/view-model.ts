import { BigNumber } from "@prisma/orm-postgres/runtime";

import type { RankingAwardTitle, RankingBoard, RankingRow } from "./board-state";
import { formatPublishedAt, formatSchoolYear } from "./format";
import type {
  AwardBadgeTone,
  AwardTitleSummaryView,
  CouncilCaseView,
  CouncilDecisionRecordView,
  QuotaSummaryView,
  RankingRowView,
  RankingViewData,
} from "./view-types";

const PERCENT = 100;

function toneOfTitle(title: RankingAwardTitle): AwardBadgeTone {
  if (title.quotaPercent !== null) return "info";
  if (title.minTotalScore === null) return "neutral";
  return "success";
}

function describePeriod(schoolYearLabel: string, publishedAt: Date | null): string {
  if (publishedAt !== null) {
    return `Năm học ${schoolYearLabel} · Đã công bố lúc ${formatPublishedAt(publishedAt)}`;
  }
  return `Năm học ${schoolYearLabel} · Chưa công bố`;
}

function buildAwardSummaries(
  titles: readonly RankingAwardTitle[],
  rows: readonly RankingRow[],
  hasMissing: boolean,
): AwardTitleSummaryView[] {
  return titles.map((title) => ({
    code: title.code,
    name: title.name,
    tone: toneOfTitle(title),
    count: hasMissing ? null : rows.filter((row) => row.titleCode === title.code).length,
  }));
}

function buildQuotaSummary(
  titles: readonly RankingAwardTitle[],
  rows: readonly RankingRow[],
  hasMissing: boolean,
): QuotaSummaryView | null {
  const limited = titles.find((title) => title.quotaPercent !== null);
  if (!limited || limited.quotaPercent === null) return null;

  const minTotalScore = limited.minTotalScore === null ? null : limited.minTotalScore.toFixed();
  const quotaPercent = limited.quotaPercent.toFixed();
  if (hasMissing) {
    return { titleName: limited.name, minTotalScore, quotaPercent, eligibleCount: null, maxSeats: null };
  }

  const eligibleCount = limited.minTotalScore === null
    ? rows.length
    : rows.filter((row) => row.totalScore.isGreaterThanOrEqualTo(limited.minTotalScore!)).length;
  const maxSeats = limited.quotaPercent
    .times(eligibleCount)
    .dividedBy(PERCENT)
    .integerValue(BigNumber.ROUND_FLOOR)
    .toNumber();
  return { titleName: limited.name, minTotalScore, quotaPercent, eligibleCount, maxSeats };
}

function buildRowViews(
  rows: readonly RankingRow[],
  titleByCode: ReadonlyMap<string, RankingAwardTitle>,
  contestedIds: ReadonlySet<string>,
): RankingRowView[] {
  return rows.map((row) => {
    const title = row.titleCode === null ? undefined : titleByCode.get(row.titleCode);
    return {
      unitId: row.unitId,
      unitName: row.unitName,
      criteriaScore: row.criteriaScore.toFixed(),
      bonusScore: row.bonusScore.toFixed(),
      deductionScore: row.deductionScore.toFixed(),
      totalScore: row.totalScore.toFixed(),
      rank: row.rank,
      titleName: title?.name ?? null,
      titleTone: title ? toneOfTitle(title) : null,
      isWaitingCouncil: contestedIds.has(row.unitId),
    };
  });
}

function buildCouncilCaseView(
  board: RankingBoard,
  titleByCode: ReadonlyMap<string, RankingAwardTitle>,
): CouncilCaseView | null {
  if (!board.councilCase) return null;
  const rowByUnit = new Map(board.rows.map((row) => [row.unitId, row]));
  const titleName = titleByCode.get(board.councilCase.titleCode)?.name ?? board.councilCase.titleCode;
  const candidates = board.councilCase.unitIds.flatMap((unitId) => {
    const row = rowByUnit.get(unitId);
    if (!row) return [];
    return [{
      unitId: row.unitId,
      unitName: row.unitName,
      criteriaScore: row.criteriaScore.toFixed(),
      totalScore: row.totalScore.toFixed(),
    }];
  });
  return {
    titleCode: board.councilCase.titleCode,
    titleName,
    seats: board.councilCase.seats,
    candidates,
  };
}

function buildCouncilDecisions(rows: readonly RankingRow[]): CouncilDecisionRecordView[] {
  const byReason = new Map<string, string[]>();
  for (const row of rows) {
    const reason = row.councilDecision?.trim();
    if (!reason) continue;
    const names = byReason.get(reason);
    if (names) names.push(row.unitName);
    else byReason.set(reason, [row.unitName]);
  }
  return Array.from(byReason.entries(), ([reason, unitNames]) => ({ reason, unitNames }));
}

/** Chuyển RankingBoard sang dữ liệu thuần để truyền an toàn sang client component. */
export function toRankingViewData(board: RankingBoard): RankingViewData {
  const publishedAt = board.period.publishedAt?.toISOString() ?? null;
  const isPublished = publishedAt !== null;
  const hasMissing = !isPublished && board.missing.length > 0;
  const schoolYearLabel = formatSchoolYear(board.period.schoolYear);
  const titleByCode = new Map(board.awardTitles.map((title) => [title.code, title]));
  const contestedIds = new Set(board.councilCase?.unitIds ?? []);

  return {
    periodId: board.period.id,
    publishedAt,
    schoolYearLabel,
    description: describePeriod(schoolYearLabel, board.period.publishedAt),
    isPublished,
    version: board.version,
    awardTitles: buildAwardSummaries(board.awardTitles, board.rows, hasMissing),
    quota: buildQuotaSummary(board.awardTitles, board.rows, hasMissing),
    missing: board.missing.map((unit) => ({
      unitId: unit.unitId,
      unitName: unit.unitName,
      items: unit.items.map(({ code, title, kind }) => ({ code, title, kind })),
    })),
    rows: buildRowViews(board.rows, titleByCode, contestedIds),
    councilCase: buildCouncilCaseView(board, titleByCode),
    councilDecisions: isPublished ? buildCouncilDecisions(board.rows) : [],
  };
}
