import { recordChange } from "@/modules/audit";
import type { db as appDb } from "@/prisma/db";

import { validateReopenReason } from "./publish-input";
import {
  type AuditCouncilDecision,
  type AuditRankingRow,
  buildPublishedPeriodAuditValue,
  type LockedPeriodState,
  lockLatestPeriod,
  PublishError,
  type Transaction,
} from "./publish-ranking";
import type { EntryRow } from "./ranking-board";

export interface ReopenRankingInput {
  actorId: string;
  periodId: string;
  publishedAt: string;
  reason: string;
}

/**
 * Mở lại kết quả xếp loại đã công bố của kỳ mới nhất trong một giao dịch:
 * xóa bảng kết quả, mở khóa các mục đang khóa, đưa kỳ về đang thẩm định và ghi nhật ký.
 */
export async function reopenRanking(db: typeof appDb, input: ReopenRankingInput): Promise<void> {
  const reasonError = validateReopenReason(input.reason);
  if (reasonError) throw new PublishError(reasonError);
  const reason = input.reason.trim();

  await db.transaction(async (tx) => {
    const locked = await lockLatestPeriod(tx, true);
    const publishedAt = locked.period.publishedAt!;
    if (locked.period.id !== input.periodId || publishedAt.toISOString() !== input.publishedAt) {
      throw new PublishError("Kết quả xếp loại đã thay đổi từ lúc mở trang. Tải lại trang rồi thử lại.");
    }
    const dossierIds = locked.dossiers.map(({ id }) => id);
    const savedResults = await readSavedResultsForReopen(tx, dossierIds);

    if (dossierIds.length > 0) {
      await tx.orm.public.RankingResult.where((row) => row.dossierId.in(dossierIds)).deleteAll();
    }
    await unlockLockedEntries(tx, locked.entries, input.actorId, reason);
    await reopenPeriod(tx, locked.period, publishedAt, savedResults, input.actorId, reason);
  });
}

async function readSavedResultsForReopen(tx: Transaction, dossierIds: readonly string[]) {
  if (dossierIds.length === 0) return [];
  return tx.orm.public.RankingResult
    .where((row) => row.dossierId.in(dossierIds))
    .orderBy([(row) => row.rank.asc(), (row) => row.totalScore.desc(), (row) => row.dossierId.asc()])
    .include("dossier")
    .include("awardTitle")
    .all();
}

type SavedResultRow = Awaited<ReturnType<typeof readSavedResultsForReopen>>[number];

async function unlockLockedEntries(
  tx: Transaction,
  entries: readonly EntryRow[],
  actorId: string,
  reason: string,
): Promise<void> {
  const toUnlock = entries.filter((entry) => entry.status === "locked");
  if (toUnlock.length === 0) return;

  await tx.orm.public.DossierEntry
    .where((row) => row.id.in(toUnlock.map(({ id }) => id)))
    .updateAndCount({ status: "scored" });
  for (const entry of toUnlock) {
    const score = entry.officialScore?.toFixed() ?? null;
    await recordChange(tx, {
      actorId,
      action: "entry.unlock",
      entityType: "DossierEntry",
      entityId: entry.id,
      oldValue: { status: "locked", officialScore: score },
      newValue: { status: "scored", officialScore: score },
      reason,
    });
  }
}

function extractCouncilDecision(savedResults: readonly SavedResultRow[]): AuditCouncilDecision | undefined {
  const contested = savedResults.filter((row) => row.councilDecision !== null);
  if (contested.length === 0) return undefined;
  const winners = contested.filter((row) => row.awardTitle.quotaPercent !== null);
  if (winners.length === 0) return undefined;
  return {
    titleCode: winners[0].awardTitle.code,
    unitIds: winners.map((row) => row.dossier.unitId),
    reason: winners[0].councilDecision!,
  };
}

async function reopenPeriod(
  tx: Transaction,
  period: LockedPeriodState["period"],
  publishedAt: Date,
  savedResults: readonly SavedResultRow[],
  actorId: string,
  reason: string,
): Promise<void> {
  await tx.orm.public.EvaluationPeriod
    .where({ id: period.id })
    .updateFirst({ publishedAt: null, status: "reviewing" });

  const rows: AuditRankingRow[] = savedResults.map((row) => ({
    unitId: row.dossier.unitId,
    criteriaScore: row.criteriaScore,
    bonusScore: row.bonusScore,
    deductionScore: row.deductionScore,
    totalScore: row.totalScore,
    rank: row.rank,
    titleCode: row.awardTitle.code,
  }));
  const councilDecision = extractCouncilDecision(savedResults);

  await recordChange(tx, {
    actorId,
    action: "period.reopen",
    entityType: "EvaluationPeriod",
    entityId: period.id,
    oldValue: buildPublishedPeriodAuditValue(period.status, publishedAt, rows, councilDecision),
    newValue: { status: "reviewing", publishedAt: null },
    reason,
  });
}
