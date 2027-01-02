import { recordChange } from "@/modules/audit";
import type { db as appDb } from "@/prisma/db";

import { readDossierContents } from "./dossier-contents";
import { type DraftContext, DraftError, type DraftOwner, runOnDossier } from "./draft-storage";
import { findLastSent } from "./submit-dossier";
import type { Withdrawal } from "./withdrawal";

/**
 * Rút cả hồ sơ: mọi lần gửi chưa rút được ghi thời điểm, người rút và lý do; mục đã nộp về "Chưa nộp".
 * Nội dung đã gửi giữ nguyên và là bản kê khai để sửa tiếp. Có lỗi thì không đổi gì.
 */
export function withdrawDossier(db: typeof appDb, owner: DraftOwner, { round, reason }: Withdrawal): Promise<void> {
  return runOnDossier(db, owner, async (context) => {
    // Khóa mọi mục rồi mới đọc lại: Đoàn trường đang chấm hoặc phản hồi dở thì chờ xong mới xét có rút được không.
    const entries = await context.tx.orm.public.DossierEntry.where({ dossierId: context.dossier.id })
      .orderBy((row) => row.id.asc())
      .forUpdate()
      .all();
    const contents = await readDossierContents(context.tx, owner.unitId);
    const withdrawal = contents?.withdrawal;
    if (!withdrawal) throw new DraftError("Hồ sơ chưa gửi nên không cần rút.");
    if (withdrawal.blockedReason) throw new DraftError(withdrawal.blockedReason);
    if (withdrawal.round !== round) {
      throw new DraftError("Nơi khác vừa gửi thêm mục trong hồ sơ này. Xem lại hồ sơ rồi bấm rút lần nữa.");
    }

    await withdrawSendings(context, reason);
    for (const { id, status } of entries) {
      if (status === "submitted") await withdrawEntry(context, id, reason);
    }
  });
}

async function withdrawSendings({ tx, dossier, accountId }: DraftContext, withdrawalReason: string): Promise<void> {
  const { DossierSubmission } = tx.orm.public;
  // Cùng một thời điểm cho mọi lần gửi, để lịch sử hiện là một lần rút.
  const withdrawnAt = new Date();
  const sendings = await DossierSubmission.where({ dossierId: dossier.id })
    .where((row) => row.withdrawnAt.isNull())
    .orderBy((row) => row.round.asc())
    .all();
  for (const { id } of sendings) {
    await DossierSubmission.where({ id }).updateFirst({ withdrawnAt, withdrawnById: accountId, withdrawalReason });
    await recordChange(tx, {
      actorId: accountId, action: "dossier.withdraw", entityType: "DossierSubmission", entityId: id,
      oldValue: { withdrawnAt: null }, newValue: { withdrawnAt: withdrawnAt.toISOString() }, reason: withdrawalReason,
    });
  }
}

async function withdrawEntry({ tx, accountId }: DraftContext, entryId: string, reason: string): Promise<void> {
  const sent = await findLastSent(tx, entryId);
  const selfScore = sent?.selfScore?.toNumber() ?? null;
  await tx.orm.public.DossierEntry.where({ id: entryId }).updateFirst({ status: "not_submitted" });
  await recordChange(tx, {
    actorId: accountId, action: "entry.withdraw", entityType: "DossierEntry", entityId: entryId,
    oldValue: { status: "submitted", selfScore }, newValue: { status: "not_submitted", selfScore }, reason,
  });
}
