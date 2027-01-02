"use server";

import { refresh } from "next/cache";

import { AccessError, requireUser } from "@/modules/auth";
import { db } from "@/prisma/db";

import { getLcdUnits } from "./lcd-units";
import { MALFORMED_INPUT, parsePublishInput } from "./publish-input";
import { PublishError, publishRanking } from "./publish-ranking";

export type PublishRankingResult = { ok: true } | { ok: false; error: string };

/** Chốt và công bố bảng xếp loại kỳ hiện tại; chỉ tin tài khoản từ phiên và kiểm tra lại input ở máy chủ. */
export async function publishRankingAction(input: unknown): Promise<PublishRankingResult> {
  try {
    const user = await requireUser("doan-truong");
    const payload = parsePublishInput(input);
    if (!payload) return { ok: false, error: MALFORMED_INPUT };

    await publishRanking(db, getLcdUnits(), {
      actorId: user.accountId,
      openedVersion: payload.openedVersion,
      council: payload.council,
    });
    refresh();
    return { ok: true };
  } catch (error) {
    if (error instanceof AccessError || error instanceof PublishError) {
      return { ok: false, error: error.message };
    }
    console.error("Lỗi khi công bố xếp loại:", error);
    return { ok: false, error: "Hệ thống đang gặp lỗi. Thử lại sau ít phút." };
  }
}
