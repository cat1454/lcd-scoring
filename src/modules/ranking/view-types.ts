export type AwardBadgeTone = "info" | "success" | "neutral";

export interface AwardTitleSummaryView {
  code: string;
  name: string;
  tone: AwardBadgeTone;
  /** null khi còn đơn vị thiếu điểm chính thức, chưa tính được số lượng. */
  count: number | null;
}

export interface QuotaSummaryView {
  titleName: string;
  minTotalScore: string | null;
  quotaPercent: string;
  eligibleCount: number | null;
  maxSeats: number | null;
}

export interface MissingItemView {
  code: string;
  title: string;
  kind: "condition" | "bonus";
}

export interface UnitMissingView {
  unitId: string;
  unitName: string;
  items: MissingItemView[];
}

export interface RankingRowView {
  unitId: string;
  unitName: string;
  criteriaScore: string;
  bonusScore: string;
  deductionScore: string;
  totalScore: string;
  rank: number | null;
  titleName: string | null;
  titleTone: AwardBadgeTone | null;
  isWaitingCouncil: boolean;
}

export interface CouncilCandidateView {
  unitId: string;
  unitName: string;
  criteriaScore: string;
  totalScore: string;
}

export interface CouncilCaseView {
  titleCode: string;
  titleName: string;
  seats: number;
  candidates: CouncilCandidateView[];
}

export interface CouncilDecisionRecordView {
  reason: string;
  unitNames: string[];
}

export interface RankingViewData {
  periodId: string;
  publishedAt: string | null;
  schoolYearLabel: string;
  description: string;
  isPublished: boolean;
  version: string;
  awardTitles: AwardTitleSummaryView[];
  quota: QuotaSummaryView | null;
  missing: UnitMissingView[];
  rows: RankingRowView[];
  councilCase: CouncilCaseView | null;
  councilDecisions: CouncilDecisionRecordView[];
}
