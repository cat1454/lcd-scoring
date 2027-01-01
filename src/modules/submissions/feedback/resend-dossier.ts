import type { db as appDb } from "@/prisma/db";

import { DraftError, type DraftOwner, runOnDossier } from "../draft-storage";
import { checkSentScores, type ScoreSubmission } from "../self-scoring";
import { rejectUnseenChanges, sendItems, type SubmittedDossier } from "../submit-dossier";
import { checkResend, getReturnState, isSupplemented, summarizeSupplements } from "./supplement";

/**
 * Gửi lại các mục đã bổ sung, thành một lần gửi mới. Mục bị trả lại mà chưa bổ sung vẫn "Cần bổ sung"
 * và gửi tiếp được tới hạn bổ sung; mục mới kê khai thì gửi ở màn Tự chấm. Có lỗi thì không lưu gì.
 */
export function resendDossier(
  db: typeof appDb,
  owner: DraftOwner,
  selfScoring: ScoreSubmission,
): Promise<SubmittedDossier> {
  return runOnDossier(db, owner, async (context) => {
    const returned = context.items.filter(({ status }) => status === "needs_supplement");
    const ready = returned.filter(isSupplemented);
    const blockedReason = checkResend(summarizeSupplements(returned.map(getReturnState)));
    if (blockedReason) throw new DraftError(blockedReason);
    rejectUnseenChanges(returned, selfScoring, isSupplemented);
    const error = checkSentScores(ready, selfScoring);
    if (error) throw new DraftError(error);
    return sendItems(context, ready, selfScoring);
  });
}
