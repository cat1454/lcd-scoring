import { FANPAGE_LINK } from "./evidence-labels";
import type { Condition, ConditionEntry, Criterion, EvidenceCode } from "./types";

/** Tình trạng kê khai của một điều kiện; khác với trạng thái xử lý (Chưa nộp, Đã nộp...). */
export type DeclarationState =
  | { status: "school_scored" }
  | { status: "missing" }
  | { status: "partial"; missingEvidence: EvidenceCode[] }
  | { status: "complete"; basis: "links" | "activities"; count: number }
  | { status: "complete"; basis: "no_evidence_needed" };

export interface Progress {
  completed: number;
  total: number;
}

function hasEvidence(entry: ConditionEntry, code: EvidenceCode): boolean {
  if (code === FANPAGE_LINK) return entry.activities.some((activity) => activity.postUrl);
  return entry.links.some((link) => link.evidenceNames.includes(code));
}

function checkEvidence(entry: ConditionEntry, required: EvidenceCode[]): DeclarationState {
  const missingEvidence = required.filter((code) => !hasEvidence(entry, code));
  if (missingEvidence.length === required.length) return { status: "missing" };
  if (missingEvidence.length > 0) return { status: "partial", missingEvidence };

  const postCount = entry.activities.filter((activity) => activity.postUrl).length;
  return { status: "complete", basis: "links", count: entry.links.length + postCount };
}

/** Đủ minh chứng là có đủ mọi loại cần nộp, không phải chỉ cần một link. */
export function getDeclarationState(condition: Condition): DeclarationState {
  const { entry, modes, requiredEvidence, requiresDeclaration } = condition;
  if (!requiresDeclaration) return { status: "school_scored" };

  if (modes) {
    const chosen = entry.participationMode;
    // Hình thức không có trong cấu hình thì LCĐ phải chọn lại.
    if (chosen === undefined || !Object.hasOwn(modes, chosen)) return { status: "missing" };
    const { evidence } = modes[chosen];
    return evidence.length === 0
      ? { status: "complete", basis: "no_evidence_needed" }
      : checkEvidence(entry, evidence);
  }

  if (requiredEvidence.length > 0) return checkEvidence(entry, requiredEvidence);

  // Không cần minh chứng, không có hình thức: LCĐ chỉ khai danh sách hoạt động.
  const count = entry.activities.length;
  return count > 0 ? { status: "complete", basis: "activities", count } : { status: "missing" };
}

/** Chỉ đếm điều kiện LCĐ phải kê khai. */
export function countProgress(conditions: Condition[]): Progress {
  const declared = conditions.filter((condition) => condition.requiresDeclaration);
  const completed = declared.filter((condition) => getDeclarationState(condition).status === "complete");
  return { completed: completed.length, total: declared.length };
}

export function listConditions(criterion: Criterion): Condition[] {
  return criterion.sections.flatMap((section) => section.conditions);
}

export function sumMaxPoints(conditions: Condition[]): number {
  return conditions.reduce((total, condition) => total + condition.maxPoints, 0);
}

/** `code` lấy từ đường dẫn nên có thể thiếu, sai hoặc lặp; khi đó về tiêu chí đầu. */
export function findCriterion(
  criteria: Criterion[],
  code: string | string[] | undefined,
): Criterion | undefined {
  return criteria.find((criterion) => criterion.code === code) ?? criteria[0];
}
