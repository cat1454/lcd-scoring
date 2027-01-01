import { recordChange } from "@/modules/audit";
import type { db as appDb } from "@/prisma/db";

import { type DraftContext, DraftError, type DraftOwner, runOnDossier, UnseenChangesError, writeEntry } from "./draft-storage";
import type { Transaction } from "./open-dossier";
import { checkSelfScoring, checkSendable, checkUnseenChanges, isScorable, type ScoreSubmission, type SelfScoring } from "./self-scoring";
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
    const { items } = context;
    const ready = items.filter(isScorable);
    const blockedReason = checkSendable(items, context);
    if (blockedReason) throw new DraftError(blockedReason);
    rejectUnseenChanges(items, selfScoring, isScorable);
    const error = checkSelfScoring(items, selfScoring);
    if (error) throw new DraftError(error);
    return sendItems(context, ready, selfScoring);
  });
}

/** Báo lỗi khi người khác vừa đổi điểm hoặc phần kê khai sắp gửi mà người gửi chưa thấy. */
export function rejectUnseenChanges(...args: Parameters<typeof checkUnseenChanges>): void {
  const error = checkUnseenChanges(...args);
  if (error) throw new UnseenChangesError(error);
}

/** Tạo lần gửi gồm các mục này. Nơi gọi đã xét điểm, xác nhận và hạn. */
export async function sendItems(
  context: DraftContext,
  items: Condition[],
  { scores, boardConfirmed }: SelfScoring,
): Promise<SubmittedDossier> {
  const { tx, dossier, accountId } = context;
  const { DossierSubmission } = tx.orm.public;
  const dossierId = dossier.id;
  const latest = await DossierSubmission.where({ dossierId }).orderBy((row) => row.round.desc()).first();
  const round = (latest?.round ?? 0) + 1;
  const { id } = await DossierSubmission.create({ dossierId, round, boardConfirmed, submittedById: accountId });

  const reason = `Gửi hồ sơ lần ${round}`;
  await recordChange(tx, {
    actorId: accountId, action: "dossier.submit", entityType: "DossierSubmission", entityId: id,
    oldValue: null, newValue: { round, itemCount: items.length }, reason,
  });
  for (const item of items) {
    await submitEntry(context, item, Number(scores[item.code]), { dossierSubmissionId: id, reason });
  }
  return { round, itemCount: items.length };
}

/** Lần nộp gần nhất của một mục, kể cả lần đã rút. */
export function findLastSent(tx: Transaction, entryId: string) {
  return tx.orm.public.EntrySubmission.where({ entryId })
    .where((row) => row.dossierSubmissionId.isNotNull())
    .orderBy((row) => row.round.desc())
    .first();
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
  const previous = await findLastSent(tx, entryId);

  await EntrySubmission.where({ id: entrySubmissionId }).updateFirst({ dossierSubmissionId });
  await DossierEntry.where({ id: entryId }).updateFirst({ status: "submitted" });
  await recordChange(tx, {
    actorId: accountId, action: "entry.submit", entityType: "DossierEntry", entityId: entryId,
    oldValue: { status: item.status, selfScore: previous?.selfScore?.toNumber() ?? null },
    newValue: { status: "submitted", selfScore },
    reason,
  });
}
