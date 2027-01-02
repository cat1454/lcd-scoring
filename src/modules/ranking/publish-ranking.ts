import type { BigNumber } from "@prisma/orm-postgres/runtime";

import { recordChange } from "@/modules/audit";
import type { db as appDb } from "@/prisma/db";

import {
  hasOfficialScore,
  type RankingBoard,
  type RankingRow,
  type RankingUnit,
} from "./board-state";
import { rankUnits } from "./rank-units";
import {
  type EntryRow,
  findLatestPeriod,
  type LoadedAwardTitle,
  loadRankingForPeriod,
} from "./ranking-board";

export type Transaction = Parameters<Parameters<(typeof appDb)["transaction"]>[0]>[0];

export interface CouncilDecisionInput {
  unitIds: readonly string[];
  reason: string;
}

export interface PublishRankingInput {
  actorId: string;
  openedVersion: string;
  council: CouncilDecisionInput | null;
}

export interface PublishedRanking {
  publishedAt: Date;
}

export interface AuditRankingRow {
  unitId: string;
  criteriaScore: BigNumber;
  bonusScore: BigNumber;
  deductionScore: BigNumber;
  totalScore: BigNumber;
  rank: number | null;
  titleCode: string | null;
}

export type AuditCouncilDecision = {
  titleCode: string;
  unitIds: string[];
  reason: string;
};

/** Lỗi do trạng thái hiện tại hoặc dữ liệu đầu vào chưa cho công bố; thông báo hiện thẳng cho người dùng. */
export class PublishError extends Error {}

export interface LockedPeriodState {
  period: NonNullable<Awaited<ReturnType<typeof findLatestPeriod>>>;
  dossiers: { id: string; unitId: string; criteriaSetId: string }[];
  entries: EntryRow[];
}

/**
 * Chốt và công bố xếp loại của kỳ mới nhất trong một giao dịch: lưu kết quả, khóa mọi điểm chính thức,
 * cập nhật trạng thái kỳ và ghi nhật ký.
 */
export function publishRanking(
  db: typeof appDb,
  units: readonly RankingUnit[],
  input: PublishRankingInput,
): Promise<PublishedRanking> {
  return db.transaction(async (tx) => {
    const locked = await lockLatestPeriod(tx, false);
    const loaded = await loadRankingForPeriod(tx, locked.period, locked.dossiers, units, locked.entries);
    if (!loaded) throw new PublishError("Chưa có bộ tiêu chí đã chốt cho năm học hiện tại.");

    assertPublishable(loaded.board, input);
    const finalRows = resolveFinalRows(loaded.board, loaded.awardTitles, input.council);
    const publishedAt = new Date();
    const auditReason = `Công bố xếp loại năm học ${locked.period.schoolYear.replace("-", "–")}`;

    await saveRankingResults(tx, loaded, finalRows, publishedAt);
    await lockScoredEntries(tx, locked.entries, input.actorId, auditReason);
    await finalizePeriod(tx, locked.period, loaded.board, finalRows, input, publishedAt, auditReason);
    return { publishedAt };
  });
}

/**
 * Khóa kỳ mới nhất, hồ sơ rồi tới từng mục theo id tăng dần, khớp thứ tự khóa của openDossier
 * và việc chấm để tránh khóa chéo.
 */
export async function lockLatestPeriod(tx: Transaction, expectPublished: boolean): Promise<LockedPeriodState> {
  const latest = await findLatestPeriod(tx);
  if (!latest) {
    throw new PublishError(
      expectPublished
        ? "Chưa có năm học nào để mở lại kết quả xếp loại."
        : "Chưa có năm học nào để công bố xếp loại.",
    );
  }
  const period = (await tx.orm.public.EvaluationPeriod.where({ id: latest.id }).forUpdate().first())!;
  if (!expectPublished && period.publishedAt !== null) {
    throw new PublishError("Kết quả xếp loại của năm học này đã được công bố.");
  }
  if (expectPublished && period.publishedAt === null) {
    throw new PublishError("Kết quả xếp loại của năm học này chưa được công bố.");
  }

  const dossiers = await tx.orm.public.Dossier
    .where({ periodId: period.id })
    .orderBy((row) => row.id.asc())
    .forUpdate()
    .all();
  const dossierIds = dossiers.map(({ id }) => id);
  const entries = dossierIds.length === 0
    ? []
    : await tx.orm.public.DossierEntry
      .where((row) => row.dossierId.in(dossierIds))
      .orderBy((row) => row.id.asc())
      .forUpdate()
      .all();
  return { period, dossiers, entries };
}

function assertPublishable(board: RankingBoard, { openedVersion, council }: PublishRankingInput): void {
  if (board.missing.length > 0) {
    const itemCount = board.missing.reduce((sum, unit) => sum + unit.items.length, 0);
    throw new PublishError(
      `Còn ${board.missing.length} Liên chi đoàn thiếu điểm chính thức (tổng ${itemCount} mục), chưa thể công bố.`,
    );
  }
  if (board.version !== openedVersion) {
    throw new PublishError("Điểm số đã thay đổi sau khi mở trang. Tải lại trang để xem lại trước khi công bố.");
  }
  if (!board.councilCase && council !== null) {
    throw new PublishError("Danh sách xét đồng điểm đã thay đổi. Tải lại trang để xem lại trước khi công bố.");
  }
  if (board.councilCase && council === null) {
    throw new PublishError(
      `Có ${board.councilCase.unitIds.length} Liên chi đoàn đồng điểm ở suất cuối, cần nhập quyết định của Hội đồng thi đua.`,
    );
  }
  if (board.councilCase && council !== null && !council.reason.trim()) {
    throw new PublishError("Nhập lý do quyết định của Hội đồng thi đua.");
  }
}

function resolveFinalRows(
  board: RankingBoard,
  awardTitles: readonly LoadedAwardTitle[],
  council: CouncilDecisionInput | null,
): RankingRow[] {
  if (!board.councilCase || !council) return board.rows;
  const outcome = runCouncilRanking(board, awardTitles, council.unitIds);
  const contestedIds = new Set(board.councilCase.unitIds);
  const rowByUnit = new Map(board.rows.map((row) => [row.unitId, row]));
  const decision = council.reason.trim();
  return outcome.results.map(({ unitId, rank, titleCode }) => ({
    ...rowByUnit.get(unitId)!,
    rank,
    titleCode,
    councilDecision: contestedIds.has(unitId) ? decision : null,
  }));
}

function runCouncilRanking(
  board: RankingBoard,
  awardTitles: readonly LoadedAwardTitle[],
  unitIds: readonly string[],
) {
  try {
    return rankUnits(board.rows, awardTitles, unitIds);
  } catch (error) {
    if (error instanceof RangeError) throw new PublishError(error.message);
    throw error;
  }
}

async function saveRankingResults(
  tx: Transaction,
  loaded: { board: RankingBoard; awardTitles: readonly LoadedAwardTitle[]; dossierIdByUnitId: Map<string, string> },
  finalRows: readonly RankingRow[],
  publishedAt: Date,
): Promise<void> {
  if (finalRows.length === 0) return;
  const titleIdByCode = new Map(loaded.awardTitles.map(({ id, code }) => [code, id]));
  const records = finalRows.map((row) => {
    const dossierId = loaded.dossierIdByUnitId.get(row.unitId);
    const awardTitleId = row.titleCode === null ? undefined : titleIdByCode.get(row.titleCode);
    if (!dossierId || !awardTitleId || row.rank === null) {
      throw new PublishError(`Thiếu dữ liệu xếp loại của ${row.unitName}.`);
    }
    return {
      dossierId,
      criteriaSetId: loaded.board.criteriaSet.id,
      awardTitleId,
      criteriaScore: row.criteriaScore,
      bonusScore: row.bonusScore,
      deductionScore: row.deductionScore,
      totalScore: row.totalScore,
      rank: row.rank,
      councilDecision: row.councilDecision,
      computedAt: publishedAt,
    };
  });
  await tx.orm.public.RankingResult.createAndCount(records);
}

async function lockScoredEntries(
  tx: Transaction,
  entries: readonly EntryRow[],
  actorId: string,
  reason: string,
): Promise<void> {
  const toLock = entries.filter(
    (entry): entry is EntryRow & { officialScore: BigNumber } =>
      hasOfficialScore(entry) && entry.status !== "locked",
  );
  if (toLock.length === 0) return;
  await tx.orm.public.DossierEntry
    .where((row) => row.id.in(toLock.map(({ id }) => id)))
    .updateAndCount({ status: "locked" });
  for (const entry of toLock) {
    const score = entry.officialScore.toFixed();
    await recordChange(tx, {
      actorId,
      action: "entry.lock",
      entityType: "DossierEntry",
      entityId: entry.id,
      oldValue: { status: entry.status, officialScore: score },
      newValue: { status: "locked", officialScore: score },
      reason,
    });
  }
}

type AuditValue = Parameters<typeof recordChange>[1]["newValue"];

/** Tạo giá trị nhật ký cho trạng thái kỳ đã công bố, dùng chung giữa công bố và mở lại. */
export function buildPublishedPeriodAuditValue(
  status: string,
  publishedAt: Date,
  rows: readonly AuditRankingRow[],
  councilDecision?: AuditCouncilDecision,
): AuditValue {
  const results = rows.map(({ unitId, criteriaScore, bonusScore, deductionScore, totalScore, rank, titleCode }) => ({
    unitId,
    criteriaScore: criteriaScore.toFixed(),
    bonusScore: bonusScore.toFixed(),
    deductionScore: deductionScore.toFixed(),
    totalScore: totalScore.toFixed(),
    rank,
    titleCode,
  }));
  if (councilDecision) {
    return { status, publishedAt: publishedAt.toISOString(), results, councilDecision };
  }
  return { status, publishedAt: publishedAt.toISOString(), results };
}

async function finalizePeriod(
  tx: Transaction,
  period: LockedPeriodState["period"],
  board: RankingBoard,
  finalRows: readonly RankingRow[],
  { actorId, council }: PublishRankingInput,
  publishedAt: Date,
  reason: string,
): Promise<void> {
  await tx.orm.public.EvaluationPeriod.where({ id: period.id }).updateFirst({ publishedAt, status: "locked" });
  const councilDecision = board.councilCase && council
    ? { titleCode: board.councilCase.titleCode, unitIds: [...council.unitIds], reason: council.reason.trim() }
    : undefined;
  await recordChange(tx, {
    actorId,
    action: "period.publish",
    entityType: "EvaluationPeriod",
    entityId: period.id,
    oldValue: { status: period.status, publishedAt: null },
    newValue: buildPublishedPeriodAuditValue("locked", publishedAt, finalRows, councilDecision),
    reason,
  });
}
