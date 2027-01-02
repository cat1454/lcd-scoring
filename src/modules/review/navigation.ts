import { checkScoringEligibility } from "./review-rules";
import type { ReviewNavigableItem } from "./types";

function isUnscoredAndEligible(item: ReviewNavigableItem, now: Date): boolean {
  return item.status !== "scored" && item.status !== "approved" && checkScoringEligibility(item, now) === undefined;
}

/** Tìm mục chưa có điểm chính thức và đủ điều kiện chấm kế tiếp sau currentCode (vòng lên đầu nếu cuối danh sách). */
export function findNextUnscoredItem<T extends ReviewNavigableItem>(items: readonly T[], currentCode: string, now: Date): T | null {
  if (items.length === 0) return null;
  const currentIndex = items.findIndex((item) => item.code === currentCode);
  const startIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % items.length;
  for (let offset = 0; offset < items.length; offset += 1) {
    const candidate = items[(startIndex + offset) % items.length];
    if (candidate.code !== currentCode && isUnscoredAndEligible(candidate, now)) return candidate;
  }
  return null;
}
