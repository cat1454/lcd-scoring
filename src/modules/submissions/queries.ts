import { db } from "@/prisma/db";

import { listConditions } from "./completeness";
import { SAMPLE_BONUS } from "./sample-bonus";
import { SAMPLE_ACTIVITY_PERIOD, SAMPLE_CRITERIA } from "./sample-data";
import type { ActivityPeriod, BonusGroup, Condition, Criterion } from "./types";

/**
 * Bộ tiêu chí kèm phần kê khai của LCĐ.
 * Đang trả dữ liệu giả; khi nối dữ liệu thật (#23) thì chỉ thay phần thân hàm,
 * và phải lấy LCĐ từ phiên đăng nhập ở máy chủ.
 */
export async function getCriteriaWithEntries(): Promise<Criterion[]> {
  return SAMPLE_CRITERIA;
}

/** Các mục thưởng kèm phần kê khai của LCĐ. Đang trả dữ liệu giả, như trên. */
export async function getBonusWithEntries(): Promise<BonusGroup> {
  return SAMPLE_BONUS;
}

/** Mọi điều kiện và mục thưởng, để tìm theo mã và xét tính trùng. */
export async function getAllItems(): Promise<Condition[]> {
  const [criteria, bonus] = await Promise.all([getCriteriaWithEntries(), getBonusWithEntries()]);
  return [...criteria.flatMap(listConditions), ...bonus.items];
}

/** Khoảng ngày tính hoạt động của kỳ đang mở. Đang trả dữ liệu giả, như trên. */
export async function getActivityPeriod(): Promise<ActivityPeriod> {
  return SAMPLE_ACTIVITY_PERIOD;
}

/** Thư mục Drive Đoàn trường đã chia sẻ cho LCĐ, dữ liệu thật. `unitId` lấy từ phiên đăng nhập. */
export async function getDriveFolderUrl(unitId: string): Promise<string | null> {
  const unit = await db.orm.public.Unit.where({ id: unitId }).select("driveFolderUrl").first();
  return unit?.driveFolderUrl ?? null;
}
