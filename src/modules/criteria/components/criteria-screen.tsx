import { requirePageUser } from "@/modules/auth";
import { db } from "@/prisma/db";

import { getLatestCriteriaSet } from "../criteria-sets";
import { CriteriaImport } from "./criteria-import";

/** Màn Chốt thang điểm của Đoàn trường (wireframe 04). */
export async function CriteriaScreen() {
  await requirePageUser("doan-truong");
  return <CriteriaImport latest={await getLatestCriteriaSet(db)} />;
}
