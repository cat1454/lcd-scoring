import type { AwardTitleDraft, CriteriaSetDraft, PeriodDraft } from "./types";

/** Con số tổng của một bộ tiêu chí, luôn cộng từ từng mục, không đọc số tổng ghi trong file (Q1). */
export interface CriteriaSummary {
  period: PeriodDraft;
  sectionCount: number;
  conditionCount: number;
  conditionPoints: number;
  bonusCap: number;
  criteria: { code: string; title: string; conditionCount: number; points: number }[];
  awardTitles: AwardTitleDraft[];
}

/** Phần của bộ tiêu chí đủ để tính tổng; dùng được cho cả file vừa đọc và bản đã lưu. */
export type SummarySource = Pick<CriteriaSetDraft, "period" | "bonusCap" | "criteria" | "awardTitles"> & {
  items: Pick<CriteriaSetDraft["items"][number], "kind" | "sectionCode" | "maxPoints">[];
};

export function summarize({ period, bonusCap, criteria, items, awardTitles }: SummarySource): CriteriaSummary {
  const conditions = items.filter(({ kind }) => kind === "condition");
  return {
    period,
    bonusCap,
    awardTitles,
    sectionCount: criteria.reduce((sum, { sections }) => sum + sections.length, 0),
    conditionCount: conditions.length,
    conditionPoints: sumPoints(conditions),
    criteria: criteria.map(({ code, title, sections }) => {
      const codes = new Set<string | null>(sections.map((section) => section.code));
      const own = conditions.filter(({ sectionCode }) => codes.has(sectionCode));
      return { code, title, conditionCount: own.length, points: sumPoints(own) };
    }),
  };
}

function sumPoints(items: { maxPoints: number | null }[]): number {
  return items.reduce((sum, { maxPoints }) => sum + (maxPoints ?? 0), 0);
}
