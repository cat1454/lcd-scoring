import { cache } from "react";

import { db } from "@/prisma/db";

import { type DossierContents, readDossierContents } from "./dossier-contents";

/**
 * Bộ tiêu chí kèm phần kê khai của LCĐ. `unitId` lấy từ phiên đăng nhập, không nhận từ trình duyệt.
 * Menu và trang cùng cần nên mỗi lần dựng trang chỉ đọc CSDL một lần.
 */
export const getDossierContents = cache(
  (unitId: string): Promise<DossierContents | null> => readDossierContents(db, unitId),
);

/** Thư mục Drive Đoàn trường đã chia sẻ cho LCĐ. `unitId` lấy từ phiên đăng nhập. */
export async function getDriveFolderUrl(unitId: string): Promise<string | null> {
  const unit = await db.orm.public.Unit.where({ id: unitId }).select("driveFolderUrl").first();
  return unit?.driveFolderUrl ?? null;
}
