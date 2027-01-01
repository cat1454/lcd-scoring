import { recordChange } from "@/modules/audit";
import type { db as appDb } from "@/prisma/db";

import { type DraftContext, DraftError, type DraftOwner, runOnDossier, writeEntry } from "./draft-storage";
import { checkSelfScoring, checkSendable, checkUnseenScores, isScorable, type ScoreSubmission } from "./self-scoring";
import type { Condition } from "./types";

export interface SubmittedDossier {
  /** Lần gửi thứ mấy của hồ sơ, kể cả các lần đã rút. */
  round: number;
  /** Số điều kiện và mục thưởng nộp trong lần này. */
  itemCount: number;
}

interface Sending {
  dossierSubmissionId: string;
  reason: string;
}

/**
 * Gửi hồ sơ: lưu điểm vừa nhập, chuyển mọi mục kê khai đủ và còn hạn sang "Đã nộp", ghi nhật ký.
 * Mục còn thiếu giữ "Chưa nộp" và gửi thêm được ở lần sau. Có lỗi thì không lưu gì.
 */
export function submitDossier(
  db: typeof appDb,
  owner: DraftOwner,
  selfScoring: ScoreSubmission,
): Promise<SubmittedDossier> {
  return runOnDossier(db, owner, async (context) => {
    const { tx, dossier, items, isSubmitted, accountId } = context;
    const error =
      checkSendable(items, isSubmitted) ?? checkUnseenScores(items, selfScoring) ?? checkSelfScoring(items, selfScoring);
    if (error) throw new DraftError(error);

    const { DossierSubmission } = tx.orm.public;
    const dossierId = dossier.id;
    const latest = await DossierSubmission.where({ dossierId }).orderBy((row) => row.round.desc()).first();
    const round = (latest?.round ?? 0) + 1;
    const { id } = await DossierSubmission.create({
      dossierId, round, boardConfirmed: selfScoring.boardConfirmed, submittedById: accountId,
    });

    const sent = items.filter(isScorable);
    const reason = `Gửi hồ sơ lần ${round}`;
    await recordChange(tx, {
      actorId: accountId, action: "dossier.submit", entityType: "DossierSubmission", entityId: id,
      oldValue: null, newValue: { round, itemCount: sent.length }, reason,
    });
    for (const item of sent) {
      await submitEntry(context, item, Number(selfScoring.scores[item.code]), { dossierSubmissionId: id, reason });
    }
    return { round, itemCount: sent.length };
  });
}

async function submitEntry(
  context: DraftContext,
  item: Condition,
  selfScore: number,
  { dossierSubmissionId, reason }: Sending,
): Promise<void> {
  const { tx, accountId } = context;
  const { DossierEntry, EntrySubmission } = tx.orm.public;
  const { entryId, entrySubmissionId } = await writeEntry(context, item, { ...item.entry, selfScore });
  const previous = await EntrySubmission.where({ entryId })
    .where((row) => row.dossierSubmissionId.isNotNull())
    .orderBy((row) => row.round.desc())
    .first();

  await EntrySubmission.where({ id: entrySubmissionId }).updateFirst({ dossierSubmissionId });
  await DossierEntry.where({ id: entryId }).updateFirst({ status: "submitted" });
  await recordChange(tx, {
    actorId: accountId, action: "entry.submit", entityType: "DossierEntry", entityId: entryId,
    oldValue: { status: item.status, selfScore: previous?.selfScore?.toNumber() ?? null },
    newValue: { status: "submitted", selfScore },
    reason,
  });
}
