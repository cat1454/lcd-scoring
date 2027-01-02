import { cache } from "react";

import { db } from "@/prisma/db";

import { countProgress, listConditions } from "./completeness";
import { getCurrentStep } from "./current-step";
import { type DossierContents, readDossierContents } from "./dossier-contents";
import { formatSchoolYear } from "./school-year";

/**
 * Bộ tiêu chí kèm phần kê khai của LCĐ. `unitId` lấy từ phiên đăng nhập, không nhận từ trình duyệt.
 * Menu và trang cùng cần nên mỗi lần dựng trang chỉ đọc CSDL một lần.
 */
export const getDossierContents = cache(
  (unitId: string): Promise<DossierContents | null> => readDossierContents(db, unitId),
);

/** Năm học và bước đang làm cho khung chung; mới có năm đang mở, vì chưa có màn nào xem được năm cũ. */
export async function getDossierOverview(unitId: string): Promise<{ years: string[]; currentStep: number }> {
  const contents = await getDossierContents(unitId);
  if (!contents) return { years: [], currentStep: getCurrentStep(null) };
  const { status, criteria, period } = contents;
  const progress = countProgress(criteria.flatMap(listConditions));
  return {
    years: [formatSchoolYear(period.schoolYear)],
    currentStep: getCurrentStep({ status, progress, isPublished: period.isPublished }),
  };
}

/** Thư mục Drive Đoàn trường đã chia sẻ cho LCĐ. `unitId` lấy từ phiên đăng nhập. */
export async function getDriveFolderUrl(unitId: string): Promise<string | null> {
  const unit = await db.orm.public.Unit.where({ id: unitId }).select("driveFolderUrl").first();
  return unit?.driveFolderUrl ?? null;
}
