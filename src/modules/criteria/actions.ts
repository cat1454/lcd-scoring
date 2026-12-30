"use server";

import { refresh } from "next/cache";

import { AccessError, requireUser } from "@/modules/auth";
import { db } from "@/prisma/db";

import { finalizeCriteriaSet, FinalizeError, getFinalizeStatus, type FinalizeStatus } from "./criteria-sets";
import { FILE_TOO_LARGE, MAX_FILE_BYTES } from "./file-limits";
import { parseCriteriaFile } from "./import/parse-workbook";
import { summarize, type CriteriaSummary } from "./summary";
import type { ImportIssue, ImportResult } from "./types";

export type PreviewResult =
  | { ok: true; summary: CriteriaSummary; status: FinalizeStatus }
  | { ok: false; error?: string; issues?: ImportIssue[] };

export type FinalizeResult = { ok: true; version: number } | { ok: false; error: string };

/** Đọc và kiểm tra file, chưa lưu gì. */
export async function previewCriteriaAction(formData: FormData): Promise<PreviewResult> {
  try {
    await requireUser("doan-truong");
    const result = await parseFile(formData);
    if (!result.ok) return result;
    const status = await getFinalizeStatus(db, result.draft.period.schoolYear);
    return { ok: true, summary: summarize(result.draft), status };
  } catch (error) {
    return { ok: false, error: toUserMessage(error) };
  }
}

/** Đọc lại file ở máy chủ rồi chốt; không tin số liệu trình duyệt gửi lên. */
export async function finalizeCriteriaAction(formData: FormData): Promise<FinalizeResult> {
  try {
    const user = await requireUser("doan-truong");
    const result = await parseFile(formData);
    if (!result.ok) return { ok: false, error: "File có lỗi, chưa chốt được. Hãy chọn lại file." };

    const reason = formData.get("reason");
    const { version } = await finalizeCriteriaSet(db, {
      draft: result.draft,
      sourceFileName: readFile(formData).name,
      actorId: user.accountId,
      reason: typeof reason === "string" ? reason : "",
    });
    refresh();
    return { ok: true, version };
  } catch (error) {
    return { ok: false, error: toUserMessage(error) };
  }
}

async function parseFile(formData: FormData): Promise<ImportResult> {
  return parseCriteriaFile(await readFile(formData).arrayBuffer());
}

function readFile(formData: FormData): File {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) throw new FinalizeError("Chưa chọn file, hoặc file trống.");
  if (file.size > MAX_FILE_BYTES) throw new FinalizeError(FILE_TOO_LARGE);
  return file;
}

function toUserMessage(error: unknown): string {
  if (error instanceof AccessError || error instanceof FinalizeError) return error.message;
  console.error("Lỗi khi nhập bộ tiêu chí:", error);
  return "Hệ thống đang gặp lỗi. Thử lại sau ít phút.";
}
