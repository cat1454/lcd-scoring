import type { db as appDb } from "@/prisma/db";

import { findLatestPeriod } from "./dossier-contents";

export type Transaction = Parameters<Parameters<(typeof appDb)["transaction"]>[0]>[0];

export interface OpenedDossier {
  id: string;
  criteriaSetId: string;
}

/**
 * Lấy hồ sơ của LCĐ ở năm học mới nhất và khóa tới hết giao dịch, tạo mới nếu chưa có.
 * null khi Đoàn trường chưa chốt bộ tiêu chí.
 */
export async function openDossier(tx: Transaction, unitId: string): Promise<OpenedDossier | null> {
  const period = await findLatestPeriod(tx);
  if (!period) return null;

  const { CriteriaSet, Dossier, EvaluationPeriod } = tx.orm.public;
  const key = { periodId: period.id, unitId };
  const findLocked = () => Dossier.where(key).forUpdate().first();
  const opened = await findLocked();
  if (opened) return opened;

  // Khóa kỳ trước rồi mới tìm: hai lần lưu đầu không tạo hai hồ sơ, và Đoàn trường đang chốt thì chờ để lấy bản mới.
  await EvaluationPeriod.where({ id: period.id }).forUpdate().first();
  const openedMeanwhile = await findLocked();
  if (openedMeanwhile) return openedMeanwhile;

  const criteriaSet = await CriteriaSet.where({ periodId: period.id })
    .where((set) => set.finalizedAt.isNotNull())
    .orderBy((set) => set.version.desc())
    .first();
  return criteriaSet && Dossier.create({ ...key, criteriaSetId: criteriaSet.id });
}
