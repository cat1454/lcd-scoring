import type { ScoringParams } from "@/modules/scoring";
import type { db as appDb } from "@/prisma/db";

import type { BonusGroup, Condition, ConditionEntry, Criterion, DossierPeriod } from "./types";

type Database = Pick<typeof appDb, "orm">;

/** Bộ tiêu chí của một LCĐ kèm phần đã kê khai và tự chấm. */
export interface DossierContents {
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
  const entries = dossier ? await readEntries(db, dossier.id) : new Map<string, ConditionEntry>();
  const conditions = items.map((item) => ({ sectionId: item.sectionId, condition: toCondition(item, entries.get(item.id)) }));
  return {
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

function toCondition(item: ItemRow, entry: ConditionEntry = { links: [], activities: [] }): Condition {
  // Đã kiểm tra bằng validateScoringParams khi nhập file; kiểu JSON không giữ được interface.
  const params = item.scoringParams as unknown as ScoringParams;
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
    entry,
  };
}

function toModes(modes: Record<string, { evidence: string[] }>): Condition["modes"] {
  return Object.fromEntries(Object.entries(modes).map(([mode, { evidence }]) => [mode, { evidence }]));
}

/** Số trong file bộ tiêu chí: TC1 là "1", TC1.ND3 là "3", TC1.ND3.1 là "3.1", DT4 là "4". */
function getDisplayNumber(code: string): string {
  return code.replace(/^.*(TC|ND|DT)/, "");
}

/** Bản kê khai hiện tại của từng mục, theo mã mục trong CSDL: lần có `round` lớn nhất, kể cả bản nháp. */
export async function readEntries(db: Database, dossierId: string): Promise<Map<string, ConditionEntry>> {
  const entries = await db.orm.public.DossierEntry.where({ dossierId })
    .include("submissions", (submissions) =>
      submissions
        .orderBy((row) => row.round.desc())
        .include("links", (links) => links.orderBy((row) => row.id.asc()))
        .include("activities", (activities) => activities.orderBy((row) => row.activityId.asc()).include("activity")),
    )
    .all();
  return new Map(
    entries.flatMap(({ itemId, submissions: [current] }) =>
      current
        ? [[itemId, {
            participationMode: current.participationMode ?? undefined,
            links: current.links.map(({ evidenceNames, url }) => ({ evidenceNames: [...evidenceNames], url })),
            activities: current.activities.map(({ activity: { id, name, heldOn, postUrl } }) => ({
              id, name, heldOn, postUrl: postUrl ?? undefined,
            })),
            selfScore: current.selfScore?.toNumber(),
          }] as const]
        : [],
    ),
  );
}
