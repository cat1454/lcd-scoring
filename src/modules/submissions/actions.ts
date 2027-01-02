"use server";

import { refresh } from "next/cache";

import { AccessError, requireUser } from "@/modules/auth";
import { db } from "@/prisma/db";

import { parseDeclaration } from "./declaration";
import { DraftError, type DraftOwner, saveDeclaration, saveScores, UnseenScoresError } from "./draft-storage";
import { resendDossier } from "./feedback/resend-dossier";
import { parseScores, parseSelfScoring } from "./self-scoring";
import { submitDossier } from "./submit-dossier";
import type { ConditionEntry } from "./types";
import { withdrawDossier } from "./withdraw-dossier";
import { parseWithdrawal, REASON_REQUIRED } from "./withdrawal";

export type ActionError = { ok: false; error: string };
export type SaveScoresResult = { ok: true } | ActionError;
/** `itemCount` là số điều kiện và mục thưởng đã nộp trong lần gửi. */
export type SubmitResult = { ok: true; itemCount: number } | SubmitError;
/** `hasUnseenScores`: bị từ chối vì người khác vừa lưu điểm, `error` đã nêu đủ các điểm đó. */
type SubmitError = ActionError & { hasUnseenScores?: true };
export type WithdrawResult = { ok: true } | ActionError;
export type SaveDeclarationResult = { ok: true; entry: ConditionEntry } | ActionError;

const MALFORMED_INPUT = "Dữ liệu gửi lên không đúng dạng. Tải lại trang rồi thử lại.";

/** Lưu nháp phần kê khai của một điều kiện hoặc mục thưởng. */
export async function saveDeclarationAction(conditionCode: string, input: unknown): Promise<SaveDeclarationResult> {
  return runAsLcd("lưu bản kê khai", async (owner) => {
    const draft = parseDeclaration(input);
    if (!draft) return { ok: false, error: MALFORMED_INPUT };
    const entry = await saveDeclaration(db, owner, conditionCode, draft);
    refresh();
    return { ok: true, entry };
  });
}

/** Lưu nháp điểm tự chấm, cho phép còn ô trống. */
export async function saveScoresAction(input: unknown): Promise<SaveScoresResult> {
  return runAsLcd("lưu điểm tự chấm", async (owner) => {
    const scores = parseScores(input);
    if (!scores) return { ok: false, error: MALFORMED_INPUT };
    await saveScores(db, owner, scores);
    refresh();
    return { ok: true };
  });
}

/** Gửi hồ sơ kèm điểm đang nhập; máy chủ xét lại điểm, xác nhận của Ban Chấp hành và hạn nộp. */
export async function submitDossierAction(input: unknown): Promise<SubmitResult> {
  return send("gửi hồ sơ", input, submitDossier);
}

/** Gửi lại các mục đã bổ sung kèm điểm đang nhập ở màn Phản hồi; máy chủ xét lại như trên, theo hạn bổ sung. */
export async function resendDossierAction(input: unknown): Promise<SubmitResult> {
  return send("gửi lại hồ sơ", input, resendDossier);
}

/** Rút cả hồ sơ đã gửi, kèm lý do. */
export async function withdrawDossierAction(input: unknown): Promise<WithdrawResult> {
  return runAsLcd("rút hồ sơ", async (owner) => {
    const withdrawal = parseWithdrawal(input);
    if (!withdrawal) return { ok: false, error: MALFORMED_INPUT };
    if (!withdrawal.reason) return { ok: false, error: REASON_REQUIRED };
    try {
      await withdrawDossier(db, owner, withdrawal);
      return { ok: true };
    } finally {
      // Như khi gửi: bị từ chối thường là vì hồ sơ đã đổi so với màn đang mở.
      refresh();
    }
  });
}

async function send(subject: string, input: unknown, task: typeof submitDossier): Promise<SubmitResult> {
  return runAsLcd(subject, async (owner) => {
    const selfScoring = parseSelfScoring(input);
    if (!selfScoring) return { ok: false, error: MALFORMED_INPUT };
    try {
      const { itemCount } = await task(db, owner, selfScoring);
      return { ok: true, itemCount };
    } catch (error) {
      if (error instanceof UnseenScoresError) return { ok: false, error: error.message, hasUnseenScores: true };
      throw error;
    } finally {
      // Bị từ chối cũng tải lại, vì lý do thường là hồ sơ đã đổi so với màn đang mở.
      refresh();
    }
  });
}

/** Chỉ chạy `task` khi người dùng là LCĐ, đổi lỗi thành câu cho người dùng. */
async function runAsLcd<T>(subject: string, task: (owner: DraftOwner) => Promise<T>): Promise<T | ActionError> {
  try {
    const { unitId, accountId } = await requireUser("lcd");
    return await task({ unitId, accountId });
  } catch (error) {
    if (error instanceof AccessError || error instanceof DraftError) return { ok: false, error: error.message };
    console.error(`Lỗi khi ${subject}:`, error);
    return { ok: false, error: "Hệ thống đang gặp lỗi. Thử lại sau ít phút." };
  }
}
