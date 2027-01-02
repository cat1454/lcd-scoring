"use server";

import { refresh } from "next/cache";

import { AccessError, requireUser } from "@/modules/auth";
import { db } from "@/prisma/db";

import { getLcdUnits } from "./lcd-units";
import { MALFORMED_INPUT, parsePublishInput, parseReopenInput } from "./publish-input";
import { PublishError, publishRanking } from "./publish-ranking";
import { reopenRanking } from "./reopen-ranking";

export type RankingActionResult = { ok: true } | { ok: false; error: string };

/** Chốt và công bố bảng xếp loại kỳ hiện tại; chỉ tin tài khoản từ phiên và kiểm tra lại input ở máy chủ. */
export async function publishRankingAction(input: unknown): Promise<RankingActionResult> {
  return runRankingAction("công bố xếp loại", async (actorId) => {
    const payload = parsePublishInput(input);
    if (!payload) return { ok: false, error: MALFORMED_INPUT };

    await publishRanking(db, getLcdUnits(), {
      actorId,
      openedVersion: payload.openedVersion,
      council: payload.council,
    });
    refresh();
    return { ok: true };
  });
}

/** Mở lại kết quả xếp loại đã công bố của kỳ hiện tại; chỉ tin tài khoản từ phiên và kiểm tra lại input ở máy chủ. */
export async function reopenRankingAction(input: unknown): Promise<RankingActionResult> {
  return runRankingAction("mở lại kết quả xếp loại", async (actorId) => {
    const payload = parseReopenInput(input);
    if (!payload) return { ok: false, error: MALFORMED_INPUT };

    await reopenRanking(db, {
      actorId,
      periodId: payload.periodId,
      publishedAt: payload.publishedAt,
      reason: payload.reason,
    });
    refresh();
    return { ok: true };
  });
}

async function runRankingAction(
  subject: string,
  task: (actorId: string) => Promise<RankingActionResult>,
): Promise<RankingActionResult> {
  try {
    const user = await requireUser("doan-truong");
    return await task(user.accountId);
  } catch (error) {
    if (error instanceof AccessError || error instanceof PublishError) {
      return { ok: false, error: error.message };
    }
    console.error(`Lỗi khi ${subject}:`, error);
    return { ok: false, error: "Hệ thống đang gặp lỗi. Thử lại sau ít phút." };
  }
}
