import type { ScoringParams } from "@/modules/scoring";
import type { db as appDb } from "@/prisma/db";

import {
  checkConditionSubmission,
  type ConditionReview,
  type DossierStatus,
  type EntryStatus,
  getDossierStatus,
} from "./dossier-status";
import type { BonusGroup, Condition, ConditionEntry, Criterion, DossierPeriod } from "./types";

type Database = Pick<typeof appDb, "orm">;

/** Bộ tiêu chí của một LCĐ kèm phần đã kê khai và tự chấm. */
export interface DossierContents {
  status: DossierStatus;
  criteria: Criterion[];
  bonus: BonusGroup;
  period: DossierPeriod;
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
  const now = new Date();
  const conditions = items.map((item) => ({
    sectionId: item.sectionId,
    condition: toCondition(item, entries.get(item.id), item.submissionDeadline ?? period.submissionDeadline, now),
  }));
  return {
    status: dossier ? await readDossierStatus(db, dossier.id, items, entries) : "not_submitted",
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
      startsOn: period.activityStartsOn, endsOn: period.activityEndsOn, submissionDeadline: period.submissionDeadline,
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

type ItemRow = NonNullable<Awaited<ReturnType<typeof findCriteriaSet>>>["items"][number];

function toCondition(item: ItemRow, record: EntryRecord | undefined, deadline: Date, now: Date): Condition {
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
    closedReason: getClosedReason(status, deadline, now),
    submittedScore: record?.submittedScore,
    entry: record?.entry ?? { links: [], activities: [] },
  };
}

/** Trạng thái của mục chưa có bản ghi nào trong hồ sơ. */
function getInitialStatus({ requiresDeclaration }: ItemRow): EntryStatus {
  return requiresDeclaration ? "not_submitted" : "awaiting_score";
}

function getClosedReason(status: EntryStatus, deadline: Date, now: Date): string | undefined {
  // Sửa mục bị trả lại làm ở #92, theo hạn bổ sung.
  if (status === "needs_supplement") return "Đoàn trường đã trả lại mục này để bổ sung.";
  return checkConditionSubmission({ status, isComplete: true }, deadline, now);
}

/** Xét mọi điều kiện, cùng các mục thưởng LCĐ đã nộp. */
async function readDossierStatus(
  db: Database,
  dossierId: string,
  items: readonly ItemRow[],
  entries: Map<string, EntryRecord>,
): Promise<DossierStatus> {
  const submission = await db.orm.public.DossierSubmission.where({ dossierId, withdrawnAt: null }).first();
  const conditions = items
    .filter(({ id, kind }) => kind === "condition" || entries.get(id)?.isSubmittedByUnit)
    .map((item): ConditionReview => entries.get(item.id) ?? {
      status: getInitialStatus(item), isSubmittedByUnit: false, hasOfficialScore: false, hasFeedback: false,
    });
  return getDossierStatus({ isSubmitted: submission !== null, conditions });
}

function toModes(modes: Record<string, { evidence: string[] }>): Condition["modes"] {
  return Object.fromEntries(Object.entries(modes).map(([mode, { evidence }]) => [mode, { evidence }]));
}

/** Số trong file bộ tiêu chí: TC1 là "1", TC1.ND3 là "3", TC1.ND3.1 là "3.1", DT4 là "4". */
function getDisplayNumber(code: string): string {
  return code.replace(/^.*(TC|ND|DT)/, "");
}

/** Phần của một mục trong hồ sơ. */
interface EntryRecord extends ConditionReview {
  /** Lần kê khai có `round` lớn nhất, kể cả bản nháp; không có là Đoàn trường mở mục này trước khi LCĐ kê khai. */
  entry?: ConditionEntry;
  submittedScore?: number;
}

/** Các mục đã có trong hồ sơ, theo mã mục trong CSDL. */
export async function readEntries(db: Database, dossierId: string): Promise<Map<string, EntryRecord>> {
  const entries = await db.orm.public.DossierEntry.where({ dossierId })
    .include("feedbacks", (feedbacks) => feedbacks.select("id"))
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
        entry: submissions[0] && toEntry(submissions[0]),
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
