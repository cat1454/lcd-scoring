import { listConditions, sumMaxPoints } from "./completeness";
import { type ScoreDraft, sumScores } from "./self-scoring";
import type { BonusGroup, Condition, Criterion } from "./types";

export const BONUS_GROUP_CODE = "DT";

/** Một dòng tổng trên màn tự chấm: một tiêu chí, hoặc cả phần điểm thưởng. */
export interface ScoreGroup {
  code: string;
  heading: string;
  title?: string;
  items: Condition[];
  /** Trần chung của cả nhóm; chỉ điểm thưởng có. */
  cap?: number;
}

export function toScoreGroups(criteria: Criterion[], bonus: BonusGroup): ScoreGroup[] {
  const groups: ScoreGroup[] = criteria.map((criterion) => ({
    code: criterion.code,
    heading: `Tiêu chí ${criterion.number}`,
    title: criterion.title,
    items: listConditions(criterion),
  }));
  if (bonus.items.length === 0) return groups;
  return [...groups, { code: BONUS_GROUP_CODE, heading: "Điểm thưởng", items: bonus.items, cap: bonus.cap }];
}

export function sumGroupScores({ items, cap = Infinity }: ScoreGroup, scores: ScoreDraft): number {
  return Math.min(sumScores(items, scores), cap);
}

/** Điểm cao nhất Liên chi đoàn tự chấm được; bỏ phần Đoàn trường chấm. */
export function getGroupMaxPoints({ items, cap = Infinity }: ScoreGroup): number {
  return Math.min(sumMaxPoints(items.filter((item) => item.requiresDeclaration)), cap);
}

/** Điểm cao nhất của phần Đoàn trường chấm. */
export function getSchoolMaxPoints({ items, cap = Infinity }: ScoreGroup): number {
  return Math.min(sumMaxPoints(items.filter((item) => !item.requiresDeclaration)), cap);
}
