import type { BonusGroup, Condition, ConditionEntry, Criterion, CriterionSection, EvidenceCode } from "./types";

/** Loại duy nhất chỉ lấy ở bài đăng của hoạt động, không lấy ở link Drive. */
export const FANPAGE_LINK: EvidenceCode = "fanpage_link";

/** Có link bài đăng, hoặc link Drive chứa ảnh, là đủ. */
export const LINK_OR_PHOTO: EvidenceCode = "link_or_photo";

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
  const hasPost = entry.activities.some((activity) => activity.postUrl);
  if (code === FANPAGE_LINK) return hasPost;
  return (code === LINK_OR_PHOTO && hasPost) || entry.links.some((link) => link.evidenceNames.includes(code));
}

function checkEvidence(entry: ConditionEntry, required: EvidenceCode[]): DeclarationState {
  const missingEvidence = required.filter((code) => !hasEvidence(entry, code));
  if (missingEvidence.length === required.length) return { status: "missing" };
  if (missingEvidence.length > 0) return { status: "partial", missingEvidence };

  const postCount = entry.activities.filter((activity) => activity.postUrl).length;
  return { status: "complete", basis: "links", count: entry.links.length + postCount };
}

/** Các loại phải nộp; undefined là chưa chọn hình thức, hoặc hình thức không còn trong cấu hình. */
export function getRequiredEvidence(
  { modes, requiredEvidence }: Condition,
  participationMode: string | undefined,
): EvidenceCode[] | undefined {
  if (!modes) return requiredEvidence;
  return participationMode !== undefined && Object.hasOwn(modes, participationMode)
    ? modes[participationMode].evidence
    : undefined;
}

/** Đủ minh chứng là có đủ mọi loại cần nộp, không phải chỉ cần một link. */
export function getDeclarationState(condition: Condition): DeclarationState {
  const { entry, modes, requiresDeclaration } = condition;
  if (!requiresDeclaration) return { status: "school_scored" };

  const required = getRequiredEvidence(condition, entry.participationMode);
  if (!required) return { status: "missing" };
  if (required.length > 0) return checkEvidence(entry, required);
  if (modes) return { status: "complete", basis: "no_evidence_needed" };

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

/** Mục thưởng chỉ khai khi có thành tích, nên chưa khai gì không phải là thiếu. */
export function isUnclaimedBonus({ kind, requiresDeclaration, entry }: Condition): boolean {
  return kind === "bonus" && requiresDeclaration && entry.links.length === 0 && entry.activities.length === 0;
}

/** Mục thưởng đã bắt đầu khai nhưng chưa đủ minh chứng, nên đang tính 0 điểm. */
export function countIncompleteBonus(items: Condition[]): number {
  return items.filter(
    (item) => item.requiresDeclaration && !isUnclaimedBonus(item) && getDeclarationState(item).status !== "complete",
  ).length;
}

export function listConditions(criterion: Criterion): Condition[] {
  return criterion.sections.flatMap((section) => section.conditions);
}

/** Mọi điều kiện và mục thưởng, để tìm theo mã, xét tính trùng và xét điểm. */
export function listItems({ criteria, bonus }: { criteria: Criterion[]; bonus: BonusGroup }): Condition[] {
  return [...criteria.flatMap(listConditions), ...bonus.items];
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

export interface LocatedCondition {
  criterion: Criterion;
  section: CriterionSection;
  condition: Condition;
}

/** `code` lấy từ đường dẫn hoặc trình duyệt gửi lên nên có thể thiếu hoặc sai. */
export function findCondition(criteria: Criterion[], code: string | string[] | undefined): LocatedCondition | undefined {
  for (const criterion of criteria) {
    for (const section of criterion.sections) {
      const condition = section.conditions.find((candidate) => candidate.code === code);
      if (condition) return { criterion, section, condition };
    }
  }
  return undefined;
}
