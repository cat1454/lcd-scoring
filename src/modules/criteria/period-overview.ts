import { units } from "@/config/units";
import { readRankingBoard, type RankingUnit } from "@/modules/ranking";
import type { db as appDb } from "@/prisma/db";

import { getCurrentStep } from "./current-step";

export type PeriodDatabase = Pick<typeof appDb, "orm">;

export interface PeriodOverview {
  years: string[];
  currentStep: number;
}

const LCD_UNITS: RankingUnit[] = units
  .filter(({ kind }) => kind === "lcd")
  .map(({ id, name }) => ({ id, name }));

/** Đọc năm học mới nhất và bước hiện tại ở phía Đoàn trường. */
export async function readPeriodOverview(
  db: PeriodDatabase,
  rankingUnits: readonly RankingUnit[] = LCD_UNITS,
): Promise<PeriodOverview> {
  const board = await readRankingBoard(db, rankingUnits);
  if (!board) {
    return {
      years: [],
      currentStep: getCurrentStep({
        hasFinalizedCriteria: false,
        isPublished: false,
        hasActiveSubmission: false,
        isReadyToPublish: false,
      }),
    };
  }
  const isPublished = board.period.publishedAt !== null;
  const activeSubmission = isPublished ? false : await hasActiveSubmission(db, board.period.id);
  return {
    years: [formatSchoolYear(board.period.schoolYear)],
    currentStep: getCurrentStep({
      hasFinalizedCriteria: true,
      isPublished,
      hasActiveSubmission: activeSubmission,
      isReadyToPublish: board.missing.length === 0,
    }),
  };
}

async function hasActiveSubmission(db: PeriodDatabase, periodId: string): Promise<boolean> {
  const dossiers = await db.orm.public.Dossier.where({ periodId }).select("id").all();
  if (dossiers.length === 0) return false;
  const sending = await db.orm.public.DossierSubmission
    .where((row) => row.dossierId.in(dossiers.map(({ id }) => id)))
    .where((row) => row.withdrawnAt.isNull())
    .select("id")
    .first();
  return sending !== null;
}

/** "2026-2027" trong CSDL hiện trên màn là "2026–2027". */
function formatSchoolYear(schoolYear: string): string {
  return schoolYear.replace("-", "–");
}
