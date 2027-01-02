import { BigNumber } from "@prisma/orm-postgres/runtime";

import type { db as appDb } from "@/prisma/db";

import { getSharedActivity, listActivityUsages } from "./activity-warnings";
import { listItems } from "./completeness";
import { type DeclarationSubmission, toEntry, validateDeclaration } from "./declaration";
import { getDeclarationVersion, hasSameContent } from "./declaration-version";
import { findLatestPeriod, readDossierContents, readEntries } from "./dossier-contents";
import { type EntryStatus, RESULTS_PUBLISHED } from "./dossier-status";
import { getItemHeading, getItemLabel } from "./item-label";
import { openDossier, type OpenedDossier, type Transaction } from "./open-dossier";
import { checkScoreDraft, type ScoreDraft } from "./self-scoring";
import type { Activity, Condition, ConditionEntry, EvidenceLink } from "./types";

const CRITERIA_NOT_READY = "Đoàn trường chưa chốt bộ tiêu chí cho năm học này.";

/** Liên chi đoàn chỉ ghi được mục ở các trạng thái này; mục đã nộp hoặc đã chấm thì giữ nguyên. */
const WRITABLE_STATUSES: EntryStatus[] = ["not_submitted", "needs_supplement"];

/** `unitId` và `accountId` lấy từ phiên đăng nhập, không nhận từ trình duyệt. */
export interface DraftOwner {
  unitId: string;
  accountId: string;
  /** Năm học của màn đang mở, do trình duyệt gửi lên; không còn là năm mới nhất thì từ chối. */
  schoolYear: string;
}

/** Lý do không lưu được; thông báo hiện thẳng cho người dùng. */
export class DraftError extends Error {}

/** Người khác vừa đổi điểm hoặc phần kê khai sắp gửi; câu báo đã nêu đủ các chỗ đổi. */
export class UnseenChangesError extends DraftError {}

export interface DraftContext {
  tx: Transaction;
  dossier: OpenedDossier;
  /** Mọi mục kèm phần kê khai hiện tại, đọc sau khi đã khóa hồ sơ. */
  items: Condition[];
  /** Hồ sơ có ít nhất một lần gửi chưa rút. */
  isSubmitted: boolean;
  /** Đã quá hạn nộp chung của kỳ. */
  isPastDeadline: boolean;
  accountId: string;
}

/**
 * Lưu nháp phần kê khai của một mục, giữ điểm đã nhập. Trả về bản đã lưu, kèm mã thật của hoạt động mới.
 * Bản lưu thay cả bản cũ, nên bản cũ đã khác lúc mở màn thì từ chối để không xóa mất phần người khác vừa lưu.
 */
export function saveDeclaration(
  db: typeof appDb,
  owner: DraftOwner,
  conditionCode: string,
  draft: DeclarationSubmission,
): Promise<ConditionEntry> {
  return runOnDossier(db, owner, async (context) => {
    const condition = context.items.find(({ code }) => code === conditionCode);
    if (!condition?.requiresDeclaration) {
      throw new DraftError("Liên chi đoàn không kê khai điều kiện này. Quay lại danh sách rồi thử lại.");
    }
    if (condition.closedReason) throw new DraftError(condition.closedReason);
    const [error] = Object.values(validateDeclaration(condition, draft));
    if (error) throw new DraftError(error);

    const entry = toEntry(condition, draft);
    if (getDeclarationVersion(condition.entry) !== draft.openedVersion) {
      // Lưu được rồi mà mất trả lời của máy chủ thì bấm lưu lại vẫn là đã lưu.
      if (hasSameContent(condition.entry, entry)) return condition.entry;
      throw new DraftError(
        `Phần kê khai của ${getItemLabel(condition)} đã được sửa sau khi màn này mở, nên chưa lưu để không xóa mất phần đó. ` +
          "Chép lại phần vừa nhập, tải lại trang rồi sửa tiếp.",
      );
    }
    const { itemId } = await writeEntry(context, condition, { ...entry, selfScore: condition.entry.selfScore });
    return (await readEntries(context.tx, context.dossier.id)).get(itemId)!.entry!;
  });
}

/** Lưu nháp điểm tự chấm; ô trống là chưa nhập điểm. Có một điểm sai thì không lưu điểm nào. */
export function saveScores(db: typeof appDb, owner: DraftOwner, scores: ScoreDraft): Promise<void> {
  return runOnDossier(db, owner, async (context) => {
    const error = checkScoreDraft(context.items, scores);
    if (error) throw new DraftError(error);

    for (const item of context.items) {
      if (!(item.code in scores)) continue;
      const text = scores[item.code].trim();
      const selfScore = text ? Number(text) : undefined;
      if (selfScore !== item.entry.selfScore) await writeEntry(context, item, { ...item.entry, selfScore });
    }
  });
}

/** Mở và khóa hồ sơ, đọc nội dung rồi chạy `task`, tất cả trong một giao dịch. */
export function runOnDossier<T>(
  db: typeof appDb,
  { unitId, accountId, schoolYear }: DraftOwner,
  task: (context: DraftContext) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    const period = await findLatestPeriod(tx);
    if (period && period.schoolYear !== schoolYear) {
      throw new DraftError(
        `Màn này mở từ năm học ${schoolYear}, nay đã sang năm học ${period.schoolYear}. Tải lại trang rồi làm tiếp.`,
      );
    }
    const dossier = period && (await openDossier(tx, period.id, unitId));
    const contents = dossier && (await readDossierContents(tx, unitId));
    if (!contents) throw new DraftError(CRITERIA_NOT_READY);
    // Kỳ được đọc sau khi khóa hồ sơ, còn công bố khóa mọi hồ sơ trước khi ghi: đang công bố dở thì chờ xong mới tới đây.
    if (contents.period.isPublished) throw new DraftError(RESULTS_PUBLISHED);
    const isSubmitted = contents.status !== "not_submitted";
    const { isPastDeadline } = contents.period;
    return task({ tx, dossier, items: listItems(contents), isSubmitted, isPastDeadline, accountId });
  });
}

export interface WrittenDraft {
  itemId: string;
  entryId: string;
  entrySubmissionId: string;
}

/** Ghi `entry` thành bản nháp của mục: sửa bản nháp đang có, hoặc tạo lần nộp mới. */
export async function writeEntry(
  context: DraftContext,
  condition: Condition,
  entry: ConditionEntry,
): Promise<WrittenDraft> {
  const { tx, dossier } = context;
  const { DossierEntry, EntrySubmission, ScoringItem } = tx.orm.public;
  const item = await ScoringItem.where({ criteriaSetId: dossier.criteriaSetId, code: condition.code }).first();
  const key = { dossierId: dossier.id, itemId: item!.id };
  const { id: entryId, status } =
    (await DossierEntry.where(key).forUpdate().first()) ??
    (await DossierEntry.create({ ...key, criteriaSetId: dossier.criteriaSetId, status: "not_submitted" }));
  // Nơi gọi đã xét `closedReason`; ở đây chặn trường hợp Đoàn trường vừa đổi trạng thái sau lúc đọc.
  if (status !== condition.status) {
    throw new DraftError(`${getItemHeading(condition)} vừa được Đoàn trường xử lý. Tải lại trang rồi thử lại.`);
  }
  if (!WRITABLE_STATUSES.includes(status)) {
    throw new DraftError(`${getItemHeading(condition)} đã nộp hoặc đã chấm nên không sửa được.`);
  }

  const values = {
    participationMode: entry.participationMode ?? null,
    selfScore: entry.selfScore === undefined ? null : new BigNumber(entry.selfScore),
  };
  const latest = await EntrySubmission.where({ entryId }).orderBy((row) => row.round.desc()).first();
  // Lần đã gửi thì giữ nguyên, kể cả khi đã rút.
  const isDraft = latest !== null && latest.dossierSubmissionId === null;
  if (isDraft) await EntrySubmission.where({ id: latest.id }).updateFirst(values);
  const draft = isDraft
    ? latest
    : await EntrySubmission.create({ entryId, dossierId: dossier.id, round: (latest?.round ?? 0) + 1, ...values });

  await writeLinks(context, draft.id, entry.links);
  await writeActivities(context, draft.id, await saveActivities(context, condition, entry.activities));
  return { itemId: key.itemId, entryId, entrySubmissionId: draft.id };
}

/** Link không đổi thì giữ nguyên bản ghi, để còn biết ai thêm và thêm lúc nào. */
async function writeLinks({ tx, accountId }: DraftContext, entrySubmissionId: string, links: EvidenceLink[]) {
  const table = tx.orm.public.EvidenceLink;
  const existing = await table.where({ entrySubmissionId }).all();
  for (const { id, url } of existing) {
    if (!links.some((link) => link.url === url)) await table.where({ id }).deleteAll();
  }
  for (const { url, evidenceNames } of links) {
    const current = existing.find((link) => link.url === url);
    if (current) await table.where({ id: current.id }).updateFirst({ evidenceNames });
    else await table.create({ entrySubmissionId, url, evidenceNames, addedById: accountId });
  }
}

/**
 * Lưu từng hoạt động, trả về mã của chúng. Hoạt động đang gắn ở mục khác thì không bị ghi đè,
 * chỉ được bổ sung link bài đăng còn thiếu. Mã lạ, kể cả của đơn vị khác, được coi là hoạt động mới.
 */
async function saveActivities(context: DraftContext, condition: Condition, activities: Activity[]): Promise<string[]> {
  const { tx, dossier, items } = context;
  const table = tx.orm.public.Activity;
  const known = new Map(items.flatMap(({ entry }) => entry.activities).map((activity) => [activity.id, activity]));
  const usages = listActivityUsages(items, condition.code);
  const sentIds = await findSentActivityIds(context);

  const ids: string[] = [];
  for (const activity of activities) {
    const current = known.get(activity.id);
    const isShared = getSharedActivity(activity.id, usages) !== undefined;
    const { name, heldOn, postUrl } =
      current && isShared ? { ...current, postUrl: current.postUrl ?? activity.postUrl } : activity;
    const values = { name, heldOn, postUrl: postUrl ?? null };
    const isUnchanged = current?.name === name && current.heldOn === heldOn && current.postUrl === postUrl;
    // Đã nằm trong một lần gửi thì sửa trên bản sao, để nội dung đã gửi giữ nguyên.
    if (current && (isUnchanged || !sentIds.has(current.id))) {
      if (!isUnchanged) await table.where({ id: current.id }).updateFirst(values);
      ids.push(current.id);
    } else {
      ids.push((await table.create({ dossierId: dossier.id, ...values })).id);
    }
  }
  return ids;
}

async function findSentActivityIds({ tx, dossier }: DraftContext): Promise<Set<string>> {
  const usages = await tx.orm.public.EntrySubmissionActivity.where({ dossierId: dossier.id }).include("entrySubmission").all();
  return new Set(
    usages
      .filter(({ entrySubmission }) => entrySubmission.dossierSubmissionId !== null)
      .map(({ activityId }) => activityId),
  );
}

/** Gắn đúng các hoạt động này vào bản nháp; hoạt động gỡ ra mà không còn gắn ở đâu thì xóa. */
async function writeActivities({ tx, dossier }: DraftContext, entrySubmissionId: string, activityIds: string[]) {
  const { Activity: activities, EntrySubmissionActivity: usages } = tx.orm.public;
  const attached = (await usages.where({ entrySubmissionId }).all()).map(({ activityId }) => activityId);
  for (const activityId of activityIds.filter((id) => !attached.includes(id))) {
    await usages.create({ entrySubmissionId, activityId, dossierId: dossier.id });
  }
  for (const activityId of attached.filter((id) => !activityIds.includes(id))) {
    await usages.where({ entrySubmissionId, activityId }).deleteAll();
    if (!(await usages.where({ activityId }).first())) await activities.where({ id: activityId }).deleteAll();
  }
}
