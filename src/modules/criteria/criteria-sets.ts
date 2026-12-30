import { BigNumber } from "@prisma/orm-postgres/runtime";

import { recordChange } from "@/modules/audit";
import type { db as appDb } from "@/prisma/db";

import { summarize, type CriteriaSummary } from "./summary";
import type { CriteriaSetDraft, PeriodDraft } from "./types";

type Database = typeof appDb;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Nộp được đến hết ngày hạn, theo giờ Việt Nam. */
const END_OF_DAY = "T23:59:59.999+07:00";
const FIRST_VERSION_REASON = "Chốt thang điểm lần đầu";

export interface FinalizedCriteriaSet {
  version: number;
  sourceFileName: string | null;
  finalizedAt: Date;
  summary: CriteriaSummary;
}

export interface FinalizeInput {
  draft: CriteriaSetDraft;
  sourceFileName: string;
  /** Tài khoản Đoàn trường đang chốt. */
  actorId: string;
  /** Bắt buộc từ phiên bản 2. */
  reason: string;
}

export interface FinalizeStatus {
  currentVersion: number | null;
  /** Đã có LCĐ mở hồ sơ trong kỳ thì không chốt được phiên bản mới. */
  hasDossiers: boolean;
}

/** Lỗi do trạng thái hiện tại không cho chốt; thông báo hiện thẳng cho người dùng. */
export class FinalizeError extends Error {}

/**
 * Lưu bộ tiêu chí thành một phiên bản đã chốt, kèm nhật ký, trong một giao dịch.
 * Module không có hàm sửa hay xóa bản đã chốt: muốn đổi thì chốt phiên bản mới,
 * và chỉ được khi chưa LCĐ nào mở hồ sơ trong kỳ.
 */
export async function finalizeCriteriaSet(
  db: Database,
  { draft, sourceFileName, actorId, reason }: FinalizeInput,
): Promise<{ version: number }> {
  return db.transaction(async (tx) => {
    const periodId = await lockPeriod(tx, draft.period);
    const previous = await findLatest(tx, periodId);
    if (previous && !reason.trim()) throw new FinalizeError("Nhập lý do chốt phiên bản mới.");

    const version = (previous?.version ?? 0) + 1;
    await tx.orm.public.EvaluationPeriod.where({ id: periodId }).updateFirst(periodInput(draft.period));
    const { id } = await tx.orm.public.CriteriaSet.create({
      periodId, version, sourceFileName, bonusCap: new BigNumber(draft.bonusCap), finalizedAt: new Date(), finalizedById: actorId,
    });
    await createContents(tx, id, draft);
    await recordChange(tx, {
      actorId, action: "criteria.finalize", entityType: "CriteriaSet", entityId: id,
      oldValue: previous && toAuditValue(previous.version, previous.sourceFileName, previous.summary),
      newValue: toAuditValue(version, sourceFileName, summarize(draft)),
      reason: previous ? reason : FIRST_VERSION_REASON,
    });
    return { version };
  });
}

/** Bản đã chốt mới nhất của năm học mới nhất; null khi chưa chốt lần nào. */
export async function getLatestCriteriaSet(db: Pick<Database, "orm">): Promise<FinalizedCriteriaSet | null> {
  const period = await db.orm.public.EvaluationPeriod.where({ term: "full_year" })
    .orderBy((row) => row.schoolYear.desc())
    .first();
  return period && findLatest(db, period.id);
}

/** Năm học này đã chốt tới phiên bản nào và còn chốt được nữa không, để báo ngay lúc xem trước. */
export async function getFinalizeStatus(db: Pick<Database, "orm">, schoolYear: string): Promise<FinalizeStatus> {
  const period = await db.orm.public.EvaluationPeriod.where({ schoolYear, term: "full_year" }).first();
  if (!period) return { currentVersion: null, hasDossiers: false };
  const [latest, dossier] = await Promise.all([
    findLatest(db, period.id),
    db.orm.public.Dossier.where({ periodId: period.id }).first(),
  ]);
  return { currentVersion: latest?.version ?? null, hasDossiers: dossier !== null };
}

/**
 * Lấy kỳ của năm học, tạo mới nếu chưa có. Khóa FOR UPDATE để hai lần chốt không trùng số phiên bản,
 * và để việc mở hồ sơ mới (có khóa ngoại tới kỳ) phải chờ tới khi chốt xong.
 */
async function lockPeriod(tx: Transaction, draft: PeriodDraft): Promise<string> {
  const { EvaluationPeriod, Dossier } = tx.orm.public;
  const key = { schoolYear: draft.schoolYear, term: "full_year" as const };
  // Bỏ qua khi đã có, để hai lần chốt đầu tiên cùng lúc không va nhau.
  await EvaluationPeriod.createAndCount([{ ...key, ...periodInput(draft) }], {
    onConflict: "skip", conflictOn: ["schoolYear", "term"],
  });
  const { id } = (await EvaluationPeriod.where(key).forUpdate().first())!;
  if (await Dossier.where({ periodId: id }).first()) {
    throw new FinalizeError(`Năm học ${draft.schoolYear} đã có Liên chi đoàn mở hồ sơ nên không chốt được phiên bản mới.`);
  }
  return id;
}

/** Chốt xong là LCĐ bắt đầu kê khai. */
function periodInput({ activityStartsOn, activityEndsOn, submissionDeadline }: PeriodDraft) {
  return {
    activityStartsOn, activityEndsOn, status: "collecting" as const,
    submissionDeadline: new Date(`${submissionDeadline}${END_OF_DAY}`),
  };
}

async function createContents(tx: Transaction, criteriaSetId: string, draft: CriteriaSetDraft): Promise<void> {
  const { AwardTitle, Criterion, CriterionSection, ScoringItem } = tx.orm.public;
  const sectionIds = new Map<string, string>();
  for (const { sections, ...criterion } of draft.criteria) {
    const { id: criterionId } = await Criterion.create({ criteriaSetId, ...criterion });
    for (const section of sections) {
      const { id } = await CriterionSection.create({ criteriaSetId, criterionId, ...section });
      sectionIds.set(section.code, id);
    }
  }
  await ScoringItem.createAndCount(draft.items.map(({ sectionCode, maxPoints, scoringParams, ...item }, index) => ({
    ...item, criteriaSetId, position: index + 1, maxPoints: toDecimal(maxPoints),
    sectionId: sectionCode === null ? null : sectionIds.get(sectionCode)!,
    scoringParams: JSON.parse(JSON.stringify(scoringParams)), // interface không gán thẳng được cho kiểu JSON
  })));
  await AwardTitle.createAndCount(draft.awardTitles.map(({ minTotalScore, quotaPercent, ...title }) => ({
    ...title, criteriaSetId, minTotalScore: toDecimal(minTotalScore), quotaPercent: toDecimal(quotaPercent),
    quotaRounding: quotaPercent === null ? null : ("down" as const),
  })));
}

async function findLatest(db: Pick<Database, "orm">, periodId: string): Promise<FinalizedCriteriaSet | null> {
  const criteriaSet = await db.orm.public.CriteriaSet.where({ periodId })
    .where((set) => set.finalizedAt.isNotNull())
    .orderBy((set) => set.version.desc())
    .include("period")
    .include("criteria", (criteria) =>
      criteria.orderBy((row) => row.position.asc()).include("sections", (sections) => sections.orderBy((row) => row.position.asc())),
    )
    .include("items", (items) => items.select("kind", "sectionId", "maxPoints"))
    .include("awardTitles", (titles) => titles.orderBy((row) => row.position.asc()))
    .first();
  if (!criteriaSet) return null;

  const { version, sourceFileName, finalizedAt, period, bonusCap, criteria, items, awardTitles } = criteriaSet;
  const sectionCodes = new Map(criteria.flatMap(({ sections }) => sections.map(({ id, code }) => [id, code] as const)));
  const summary = summarize({
    period: {
      schoolYear: period.schoolYear, activityStartsOn: period.activityStartsOn, activityEndsOn: period.activityEndsOn,
      submissionDeadline: toVietnamDate(period.submissionDeadline),
    },
    bonusCap: bonusCap.toNumber(),
    criteria,
    items: items.map(({ kind, sectionId, maxPoints }) => ({
      kind, sectionCode: sectionId && sectionCodes.get(sectionId)!, maxPoints: maxPoints && maxPoints.toNumber(),
    })),
    awardTitles: awardTitles.map(({ code, name, position, minTotalScore, quotaPercent, tieBreakers }) => ({
      code, name, position, tieBreakers: [...tieBreakers],
      minTotalScore: minTotalScore && minTotalScore.toNumber(), quotaPercent: quotaPercent && quotaPercent.toNumber(),
    })),
  });
  return { version, sourceFileName, finalizedAt: finalizedAt!, summary };
}

/** Nhật ký chỉ ghi số tổng; nội dung đầy đủ của mỗi phiên bản vẫn còn nguyên trong CSDL. */
function toAuditValue(version: number, sourceFileName: string | null, summary: CriteriaSummary) {
  const { conditionCount, conditionPoints, bonusCap, period } = summary;
  return { version, sourceFileName, conditionCount, conditionPoints, bonusCap, period: { ...period } };
}

function toDecimal(value: number | null): BigNumber | null {
  return value === null ? null : new BigNumber(value);
}

function toVietnamDate(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(date);
}
