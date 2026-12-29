import type { ScoringParams } from "@/modules/scoring";

/** Dữ liệu đọc được từ file Excel, chưa lưu. Tên theo src/prisma/contract.prisma; ngày dạng yyyy-mm-dd. */

export type DataSource =
  | "unit_declaration"
  | "external_sheet"
  | "mobilization_log"
  | "contest_organizer"
  | "external_system";

export interface PeriodDraft {
  schoolYear: string;
  activityStartsOn: string;
  activityEndsOn: string;
  /** LCĐ nộp được đến hết ngày này. */
  submissionDeadline: string;
}

export interface SectionDraft {
  code: string;
  position: number;
  title: string;
}

export interface CriterionDraft extends SectionDraft {
  sections: SectionDraft[];
}

/** Phần chữ của một điều kiện, mục thưởng hoặc mục trừ, giữ nguyên văn trong file. */
export interface ItemText {
  kind: "condition" | "bonus" | "deduction";
  code: string;
  /** Mã nội dung đánh giá, ví dụ TC1.ND1; null với mục thưởng và mục trừ. */
  sectionCode: string | null;
  title: string;
  /** null với mục trừ. */
  maxPoints: number | null;
  scoringRuleText: string | null;
  resultRequirement: string | null;
  evidenceRequirement: string | null;
  externalUrl: string | null;
  note: string | null;
}

/** Phần cấu hình của một mục, đọc từ sheet "Cấu hình chấm". */
export interface ItemConfig {
  scoringParams: ScoringParams;
  dataSource: DataSource;
  requiresDeclaration: boolean;
  requiredEvidence: string[];
  reviewChecks: string[];
  countsActivityOnce: boolean;
  activityStartsOn: string | null;
  activityEndsOn: string | null;
}

export type ItemDraft = ItemText & ItemConfig;

export interface AwardTitleDraft {
  code: string;
  name: string;
  position: number;
  minTotalScore: number | null;
  quotaPercent: number | null;
  tieBreakers: ("criteria_score" | "council")[];
}

export interface CriteriaSetDraft {
  period: PeriodDraft;
  bonusCap: number;
  criteria: CriterionDraft[];
  items: ItemDraft[];
  awardTitles: AwardTitleDraft[];
}

/** Một lỗi trong file, đủ để người nhập tìm đúng chỗ sửa. */
export interface ImportIssue {
  sheet: string;
  /** Số dòng như Excel hiện; không có khi lỗi thuộc cả sheet. */
  row?: number;
  message: string;
}

export type ImportResult = { ok: true; draft: CriteriaSetDraft } | { ok: false; issues: ImportIssue[] };
