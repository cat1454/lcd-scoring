import { BigNumber } from "@prisma/orm-postgres/runtime";

import { formatDisplayNumber } from "../unit-result/format";
import type { CriteriaSetWithContents, UnitResultAwardTitle } from "../unit-result/read-unit-result";

interface HistoryCriteriaCondition {
  code: string;
  number: string;
  title: string;
  maxPoints: BigNumber;
  requiresDeclaration: boolean;
}

interface HistoryCriteriaSection {
  code: string;
  number: string;
  title: string;
  conditions: HistoryCriteriaCondition[];
}

export interface HistoryCriteriaGroup {
  code: string;
  number: string;
  title: string;
  maxPoints: BigNumber;
  sections: HistoryCriteriaSection[];
}

interface HistoryBonusItem {
  code: string;
  number: string;
  title: string;
  maxPoints: BigNumber;
  requiresDeclaration: boolean;
}

interface HistoryDeductionItem {
  code: string;
  title: string;
}

export interface HistoryCriteriaSetView {
  id: string;
  version: number;
  sourceFileName: string | null;
  finalizedAt: Date | null;
  bonusCap: BigNumber;
  conditionCount: number;
  totalConditionPoints: BigNumber;
  criteria: HistoryCriteriaGroup[];
  bonusItems: HistoryBonusItem[];
  deductionItems: HistoryDeductionItem[];
  awardTitles: UnitResultAwardTitle[];
}

const ZERO = new BigNumber(0);

export function buildCriteriaSetView(criteriaSet: CriteriaSetWithContents): HistoryCriteriaSetView {
  const conditionItems = criteriaSet.items.filter(({ kind }) => kind === "condition");
  const criteria = criteriaSet.criteria.map((criterion) => buildCriteriaGroup(criterion, conditionItems));
  const bonusItems = criteriaSet.items
    .filter(({ kind }) => kind === "bonus")
    .map((item) => ({
      code: item.code,
      number: formatDisplayNumber(item.code),
      title: item.title,
      maxPoints: item.maxPoints!,
      requiresDeclaration: item.requiresDeclaration,
    }));
  const deductionItems = criteriaSet.items
    .filter(({ kind }) => kind === "deduction")
    .map(({ code, title }) => ({ code, title }));
  const awardTitles = criteriaSet.awardTitles.map((title) => ({
    code: title.code,
    name: title.name,
    position: title.position,
    minTotalScore: title.minTotalScore,
    quotaPercent: title.quotaPercent,
    quotaRounding: title.quotaRounding,
    tieBreakers: [...title.tieBreakers],
  }));

  return {
    id: criteriaSet.id,
    version: criteriaSet.version,
    sourceFileName: criteriaSet.sourceFileName,
    finalizedAt: criteriaSet.finalizedAt,
    bonusCap: criteriaSet.bonusCap,
    conditionCount: conditionItems.length,
    totalConditionPoints: sumPoints(conditionItems.map((item) => item.maxPoints!)),
    criteria,
    bonusItems,
    deductionItems,
    awardTitles,
  };
}

function buildCriteriaGroup(
  criterion: CriteriaSetWithContents["criteria"][number],
  conditionItems: readonly CriteriaSetWithContents["items"][number][],
): HistoryCriteriaGroup {
  const sections: HistoryCriteriaSection[] = criterion.sections.map((section) => ({
    code: section.code,
    number: formatDisplayNumber(section.code),
    title: section.title,
    conditions: conditionItems
      .filter((item) => item.sectionId === section.id)
      .map((item) => ({
        code: item.code,
        number: formatDisplayNumber(item.code),
        title: item.title,
        maxPoints: item.maxPoints!,
        requiresDeclaration: item.requiresDeclaration,
      })),
  }));
  const maxPoints = sumPoints(sections.flatMap((section) => section.conditions.map((c) => c.maxPoints)));
  return {
    code: criterion.code,
    number: formatDisplayNumber(criterion.code),
    title: criterion.title,
    maxPoints,
    sections,
  };
}

function sumPoints(values: readonly BigNumber[]): BigNumber {
  return values.reduce((sum, value) => sum.plus(value), ZERO);
}
