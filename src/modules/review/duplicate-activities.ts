import type { DuplicateActivityWarning, ReviewActivity, ReviewItemActivities } from "./types";

function normalizeName(name: string): string {
  return name.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");
}

function isDuplicate(first: ReviewActivity, second: ReviewActivity): boolean {
  const firstId = first.id?.trim() ?? "";
  if (firstId && firstId === (second.id?.trim() ?? "")) return true;
  const heldOn = first.heldOn.trim();
  if (!heldOn || heldOn !== second.heldOn.trim()) return false;
  const name = normalizeName(first.name);
  return name !== "" && name === normalizeName(second.name);
}

/** Tìm cảnh báo hoạt động gắn trùng (Q13) giữa mục đang thẩm định và các mục khác cùng áp quy tắc tính một lần. */
export function findDuplicateActivityWarnings(
  currentItem: ReviewItemActivities,
  allItems: readonly ReviewItemActivities[],
): DuplicateActivityWarning[] {
  if (!currentItem.countsActivityOnce) return [];
  const otherItems = allItems.filter((item) => item.code !== currentItem.code && item.countsActivityOnce);
  if (otherItems.length === 0) return [];
  const warnings: DuplicateActivityWarning[] = [];
  for (const activity of currentItem.activities) {
    const labels = new Set<string>();
    for (const other of otherItems) {
      if (other.activities.some((candidate) => isDuplicate(activity, candidate))) {
        labels.add(other.label.trim() || other.code);
      }
    }
    if (labels.size === 0) continue;
    const activityId = activity.id?.trim();
    warnings.push({ ...(activityId ? { activityId } : {}), activityName: activity.name.trim(), heldOn: activity.heldOn.trim(), conflictingItemLabels: Array.from(labels) });
  }
  return warnings;
}
