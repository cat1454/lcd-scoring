import type { ScoringParams } from "@/modules/scoring";
import type { db as appDb } from "@/prisma/db";

import {
  checkConditionSubmission,
  checkWithdrawal,
  type ConditionReview,
  type DossierReview,
  type DossierStatus,
  type EntryStatus,
  getDossierStatus,
  RESULTS_PUBLISHED,
} from "./dossier-status";
import { getLastReturn } from "./feedback/supplement";
import type {
  BonusGroup,
  Condition,
  ConditionEntry,
  Criterion,
  DossierPeriod,
  DossierSending,
  ItemReview,
  WithdrawalState,
} from "./types";

type Database = Pick<typeof appDb, "orm">;

/** Bộ tiêu chí của một LCĐ kèm phần đã kê khai và tự chấm. */
export interface DossierContents {
  status: DossierStatus;
  criteria: Criterion[];
  bonus: BonusGroup;
  period: DossierPeriod;
  /** Các mục có phản hồi của Đoàn trường, theo mã mục. */
  reviews: Map<string, ItemReview>;
  /** Mọi lần gửi, kể cả đã rút, từ cũ tới mới. */
  sendings: DossierSending[];
  /** Không có là hồ sơ chưa gửi hoặc đã rút. */
  withdrawal?: WithdrawalState;
}

/**
 * Đọc hồ sơ của một LCĐ ở năm học mới nhất; null khi Đoàn trường chưa chốt bộ tiêu chí.
 * Đã có hồ sơ thì dùng đúng phiên bản của hồ sơ; chưa có thì dùng bản đã chốt mới nhất, phần kê khai để trống.
 */
export async function readDossierContents(db: Database, unitId: string): Promise<DossierContents | null> {
  const period = await findLatestPeriod(db);
  if (!period) return null;

  const dossier = await db.orm.public.Dossier.where({ periodId: period.id, unitId }).first();
  const criteriaSet = dossier
    ? await findCriteriaSet(db, dossier.criteriaSetId)
    : await findLatestCriteriaSet(db, period.id);
  if (!criteriaSet) return null;

  const { criteria, items, bonusCap } = criteriaSet;
  const entries = dossier ? await readEntries(db, dossier.id) : new Map<string, EntryRecord>();
  const sendings = dossier ? await readSendings(db, dossier.id) : [];
  const now = new Date();
  const review = toDossierReview(sendings, items, entries);
  const activeSending = sendings.findLast(({ withdrawnAt }) => !withdrawnAt);
  const conditions = items.map((item) => ({
    sectionId: item.sectionId,
    condition: toCondition(item, entries.get(item.id), period, now),
  }));
  return {
    status: getDossierStatus(review),
    criteria: criteria.map(({ code, title, sections }) => ({
      code, number: Number(getDisplayNumber(code)), title,
      sections: sections.map((section) => ({
        code: section.code, number: Number(getDisplayNumber(section.code)), title: section.title,
        conditions: conditions.filter(({ sectionId }) => sectionId === section.id).map(({ condition }) => condition),
      })),
    })),
    bonus: {
      items: conditions.map(({ condition }) => condition).filter(({ kind }) => kind === "bonus"),
      cap: bonusCap.toNumber(),
    },
    period: {
      schoolYear: period.schoolYear,
      startsOn: period.activityStartsOn, endsOn: period.activityEndsOn, submissionDeadline: period.submissionDeadline,
      isPastDeadline: now > period.submissionDeadline,
      isPublished: period.publishedAt !== null,
    },
    reviews: new Map(items.flatMap(({ id, code }) => {
      const record = entries.get(id);
      return record?.hasFeedback ? [[code, { feedbacks: record.feedbacks, sentAt: record.sentAt }]] : [];
    })),
    sendings,
    withdrawal: activeSending && {
      round: activeSending.round, blockedReason: checkWithdrawal(review, period.submissionDeadline, now),
    },
  };
}

export function findLatestPeriod(db: Database) {
  return db.orm.public.EvaluationPeriod.where({ term: "full_year" }).orderBy((row) => row.schoolYear.desc()).first();
}

/** Bộ tiêu chí theo thứ tự trong file, không gồm mục trừ vì LCĐ không kê khai. */
function selectCriteriaSet(db: Database) {
  return db.orm.public.CriteriaSet.include("criteria", (criteria) =>
    criteria.orderBy((row) => row.position.asc()).include("sections", (sections) => sections.orderBy((row) => row.position.asc())),
  ).include("items", (items) => items.where((item) => item.kind.neq("deduction")).orderBy((row) => row.position.asc()));
}

function findCriteriaSet(db: Database, id: string) {
  return selectCriteriaSet(db).where({ id }).first();
}

function findLatestCriteriaSet(db: Database, periodId: string) {
  return selectCriteriaSet(db)
    .where({ periodId })
    .where((set) => set.finalizedAt.isNotNull())
    .orderBy((set) => set.version.desc())
    .first();
}

type PeriodRow = NonNullable<Awaited<ReturnType<typeof findLatestPeriod>>>;
type ItemRow = NonNullable<Awaited<ReturnType<typeof findCriteriaSet>>>["items"][number];

function toCondition(item: ItemRow, record: EntryRecord | undefined, period: PeriodRow, now: Date): Condition {
  // Đã kiểm tra bằng validateScoringParams khi nhập file; kiểu JSON không giữ được interface.
  const params = item.scoringParams as unknown as ScoringParams;
  const status = record?.status ?? getInitialStatus(item);
  return {
    code: item.code,
    kind: item.kind === "bonus" ? "bonus" : "condition",
    number: getDisplayNumber(item.code),
    title: item.title,
    maxPoints: item.maxPoints!.toNumber(), // chỉ mục trừ không có trần
    requiresDeclaration: item.requiresDeclaration,
    requiredEvidence: [...item.requiredEvidence],
    modes: params.type === "PARTICIPATION_MODE" ? toModes(params.modes) : undefined,
    countsActivityOnce: item.countsActivityOnce,
    activityStartsOn: item.activityStartsOn ?? undefined,
    activityEndsOn: item.activityEndsOn ?? undefined,
    resultRequirement: item.resultRequirement ?? undefined,
    evidenceRequirement: item.evidenceRequirement ?? undefined,
    scoringRuleText: item.scoringRuleText ?? undefined,
    status,
    closedReason: period.publishedAt
      ? RESULTS_PUBLISHED
      : getClosedReason(status, item.submissionDeadline ?? period.submissionDeadline, record, now),
    submittedScore: record?.submittedScore,
    draftedAt: record?.draftedAt,
    entry: record?.entry ?? { links: [], activities: [] },
  };
}

/** Trạng thái của mục chưa có bản ghi nào trong hồ sơ. */
function getInitialStatus({ requiresDeclaration }: ItemRow): EntryStatus {
  return requiresDeclaration ? "not_submitted" : "awaiting_score";
}

/** Mục bị trả lại thì theo hạn bổ sung của lần trả lại mới nhất, các mục khác theo hạn nộp. */
function getClosedReason(
  status: EntryStatus,
  deadline: Date,
  record: EntryRecord | undefined,
  now: Date,
): string | undefined {
  if (status !== "needs_supplement") return checkConditionSubmission({ status, isComplete: true }, deadline, now);
  const supplementDeadline = getLastReturn(record?.feedbacks ?? [])?.supplementDeadline;
  if (!supplementDeadline) return "Đoàn trường chưa ghi hạn bổ sung cho mục này.";
  return checkConditionSubmission({ status, isComplete: true, supplementDeadline }, deadline, now);
}

async function readSendings(db: Database, dossierId: string): Promise<DossierSending[]> {
  const rows = await db.orm.public.DossierSubmission.where({ dossierId }).orderBy((row) => row.round.asc()).all();
  return rows.map(({ round, submittedAt, withdrawnAt }) => ({ round, submittedAt, withdrawnAt: withdrawnAt ?? undefined }));
}

/** Xét mọi điều kiện, cùng các mục thưởng LCĐ đã nộp. */
function toDossierReview(
  sendings: DossierSending[],
  items: readonly ItemRow[],
  entries: Map<string, EntryRecord>,
): DossierReview {
  const conditions = items
    .filter(({ id, kind }) => kind === "condition" || entries.get(id)?.isSubmittedByUnit)
    .map((item): ConditionReview => entries.get(item.id) ?? {
      status: getInitialStatus(item), isSubmittedByUnit: false, hasOfficialScore: false, hasFeedback: false,
    });
  return { isSubmitted: sendings.some(({ withdrawnAt }) => !withdrawnAt), conditions };
}

function toModes(modes: Record<string, { evidence: string[] }>): Condition["modes"] {
  return Object.fromEntries(Object.entries(modes).map(([mode, { evidence }]) => [mode, { evidence }]));
}

/** Số trong file bộ tiêu chí: TC1 là "1", TC1.ND3 là "3", TC1.ND3.1 là "3.1", DT4 là "4". */
function getDisplayNumber(code: string): string {
  return code.replace(/^.*(TC|ND|DT)/, "");
}

/** Phần của một mục trong hồ sơ. */
interface EntryRecord extends ConditionReview, ItemReview {
  /** Lần kê khai có `round` lớn nhất, kể cả bản nháp; không có là Đoàn trường mở mục này trước khi LCĐ kê khai. */
  entry?: ConditionEntry;
  submittedScore?: number;
  draftedAt?: Date;
}

/** Các mục đã có trong hồ sơ, theo mã mục trong CSDL. */
export async function readEntries(db: Database, dossierId: string): Promise<Map<string, EntryRecord>> {
  const entries = await db.orm.public.DossierEntry.where({ dossierId })
    .include("feedbacks", (feedbacks) => feedbacks.orderBy((row) => row.createdAt.asc()))
    .include("submissions", (submissions) =>
      submissions
        .orderBy((row) => row.round.desc())
        .include("dossierSubmission")
        .include("links", (links) => links.orderBy((row) => row.id.asc()))
        .include("activities", (activities) => activities.orderBy((row) => row.activityId.asc()).include("activity")),
    )
    .all();
  return new Map(
    entries.map(({ itemId, status, officialScore, feedbacks, submissions }) => {
      const sent = submissions.find(({ dossierSubmission }) => dossierSubmission && !dossierSubmission.withdrawnAt);
      return [itemId, {
        status,
        isSubmittedByUnit: sent !== undefined,
        hasOfficialScore: officialScore !== null,
        hasFeedback: feedbacks.length > 0,
        submittedScore: sent?.selfScore?.toNumber(),
        sentAt: sent?.dossierSubmission?.submittedAt,
        draftedAt: submissions[0]?.dossierSubmission ? undefined : submissions[0]?.createdAt,
        entry: submissions[0] && toEntry(submissions[0]),
        feedbacks: feedbacks.map(({ content, createdAt, supplementDeadline, entrySubmissionId }) => {
          const reviewed = submissions.find(({ id }) => id === entrySubmissionId) ?? sent;
          return {
            content, createdAt, supplementDeadline: supplementDeadline ?? undefined,
            reviewedEntry: reviewed ? toEntry(reviewed) : { links: [], activities: [] },
          };
        }),
      }];
    }),
  );
}

interface EntrySubmissionRow {
  participationMode: string | null;
  selfScore: { toNumber(): number } | null;
  links: readonly { evidenceNames: readonly string[]; url: string }[];
  activities: readonly { activity: { id: string; name: string; heldOn: string; postUrl: string | null } }[];
}

function toEntry({ participationMode, selfScore, links, activities }: EntrySubmissionRow): ConditionEntry {
  return {
    participationMode: participationMode ?? undefined,
    links: links.map(({ evidenceNames, url }) => ({ evidenceNames: [...evidenceNames], url })),
    activities: activities.map(({ activity: { id, name, heldOn, postUrl } }) => ({
      id, name, heldOn, postUrl: postUrl ?? undefined,
    })),
    selfScore: selfScore?.toNumber(),
  };
}
