"use server";

import { refresh } from "next/cache";

import { db } from "@/prisma/db";

import { AccessError, type SchoolUnionUser } from "../access";
import { requireUser } from "../session";
import { createLcdAccount, LcdAccountError, resetLcdPassword, updateDriveFolder, type Credentials } from "./lcd-accounts";

export type ActionResult<T> = { ok: true; value: T } | { ok: false; error: string };

export async function createLcdAccountAction(formData: FormData): Promise<ActionResult<Credentials>> {
  return runAsSchoolUnion((user) =>
    createLcdAccount(db, {
      unitId: textOf(formData, "unitId"),
      username: textOf(formData, "username"),
      driveFolderUrl: textOf(formData, "driveFolderUrl"),
      actorId: user.accountId,
    }),
  );
}

export async function resetLcdPasswordAction(formData: FormData): Promise<ActionResult<Credentials>> {
  return runAsSchoolUnion((user) =>
    resetLcdPassword(db, {
      accountId: textOf(formData, "accountId"),
      reason: textOf(formData, "reason"),
      actorId: user.accountId,
    }),
  );
}

export async function updateDriveFolderAction(formData: FormData): Promise<ActionResult<void>> {
  return runAsSchoolUnion((user) =>
    updateDriveFolder(db, {
      unitId: textOf(formData, "unitId"),
      driveFolderUrl: textOf(formData, "driveFolderUrl"),
      reason: textOf(formData, "reason"),
      actorId: user.accountId,
    }),
  );
}

/** Kiểm tra quyền trước, làm xong thì tải lại danh sách, đổi lỗi thành câu cho người dùng. */
async function runAsSchoolUnion<T>(task: (user: SchoolUnionUser) => Promise<T>): Promise<ActionResult<T>> {
  try {
    const value = await task(await requireUser("doan-truong"));
    refresh();
    return { ok: true, value };
  } catch (error) {
    if (error instanceof AccessError || error instanceof LcdAccountError) return { ok: false, error: error.message };
    console.error("Lỗi khi quản lý tài khoản LCĐ:", error);
    return { ok: false, error: "Hệ thống đang gặp lỗi. Thử lại sau ít phút." };
  }
}

function textOf(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
