"use server";

import { refresh } from "next/cache";

import { AccessError, requireUser } from "@/modules/auth";
import { db } from "@/prisma/db";

import { listItems } from "./completeness";
import { parseDeclaration } from "./declaration";
import { CRITERIA_NOT_READY, DraftError, type DraftOwner, saveDeclaration, saveScores } from "./draft-storage";
import { getDossierContents } from "./queries";
import { checkSelfScoring, parseScores, parseSelfScoring } from "./self-scoring";
import type { ConditionEntry } from "./types";

export type ActionError = { ok: false; error: string };
export type CheckResult = { ok: true } | ActionError;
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
export async function saveScoresAction(input: unknown): Promise<CheckResult> {
  return runAsLcd("lưu điểm tự chấm", async (owner) => {
    const scores = parseScores(input);
    if (!scores) return { ok: false, error: MALFORMED_INPUT };
    await saveScores(db, owner, scores);
    refresh();
    return { ok: true };
  });
}

/**
 * Kiểm tra điểm tự chấm và xác nhận của Ban Chấp hành ở máy chủ, chưa gửi hồ sơ.
 * Phần gửi làm ở #90, sau bước kiểm tra này: xét thêm hạn nộp, ghi nhật ký,
 * và điều kiện thiếu minh chứng giữ "Chưa nộp" với 0 điểm.
 */
export async function checkSelfScoringAction(input: unknown): Promise<CheckResult> {
  return runAsLcd("kiểm tra điểm tự chấm", async ({ unitId }) => {
    const contents = await getDossierContents(unitId);
    if (!contents) return { ok: false, error: CRITERIA_NOT_READY };
    const selfScoring = parseSelfScoring(input);
    const error = selfScoring ? checkSelfScoring(listItems(contents), selfScoring) : MALFORMED_INPUT;
    return error ? { ok: false, error } : { ok: true };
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
