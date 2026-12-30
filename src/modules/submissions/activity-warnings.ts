import { listConditions } from "./completeness";
import type { Activity, ActivityPeriod, Condition, Criterion } from "./types";

/** Một hoạt động đang gắn với một điều kiện. */
export interface ActivityUsage {
  activity: Activity;
  conditionNumber: string;
  countsActivityOnce: boolean;
}

type ActivityInput = Pick<Activity, "id" | "name" | "heldOn">;

/** Hoạt động LCĐ đã khai ở các điều kiện khác điều kiện đang mở. */
export function listActivityUsages(criteria: Criterion[], currentCode: string): ActivityUsage[] {
  return criteria
    .flatMap(listConditions)
    .filter(({ code }) => code !== currentCode)
    .flatMap(({ entry, number, countsActivityOnce }) =>
      entry.activities.map((activity) => ({ activity, conditionNumber: number, countsActivityOnce })),
    );
}

const normalizeName = (name: string) => name.trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");

/** Cùng bản ghi, hoặc nhập lại cùng tên và cùng ngày. */
export function isSameActivity(a: ActivityInput, b: ActivityInput): boolean {
  if (a.id === b.id) return true;
  return a.heldOn !== "" && a.heldOn === b.heldOn && normalizeName(a.name) === normalizeName(b.name);
}

/** Đổi yyyy-mm-dd sang dd/mm/yyyy. */
export function formatDate(isoDate: string): string {
  return isoDate.split("-").reverse().join("/");
}

/** Những điều cần LCĐ xem lại nhưng không chặn lưu (Q13 và khung ngày của kỳ). */
export function getActivityWarnings(
  condition: Condition,
  activity: ActivityInput,
  usages: ActivityUsage[],
  period: ActivityPeriod,
): string[] {
  return [checkDoubleCount(condition, activity, usages), checkHeldOn(condition, activity.heldOn, period)].filter(
    (warning) => warning !== undefined,
  );
}

function checkDoubleCount(condition: Condition, activity: ActivityInput, usages: ActivityUsage[]): string | undefined {
  if (!condition.countsActivityOnce) return undefined;
  const numbers = usages
    .filter((usage) => usage.countsActivityOnce && isSameActivity(usage.activity, activity))
    .map(({ conditionNumber }) => conditionNumber);
  if (numbers.length === 0) return undefined;
  return `Hoạt động này đang gắn với điều kiện ${numbers.join(", ")}. Mỗi hoạt động chỉ được tính cho một điều kiện.`;
}

function checkHeldOn(condition: Condition, heldOn: string, period: ActivityPeriod): string | undefined {
  if (!heldOn) return undefined;
  const { activityStartsOn: startsOn = period.startsOn, activityEndsOn: endsOn = period.endsOn } = condition;
  // Dạng yyyy-mm-dd nên so theo chữ cũng là so theo ngày.
  if (startsOn <= heldOn && heldOn <= endsOn) return undefined;
  const range = `${formatDate(startsOn)} đến ${formatDate(endsOn)}`;
  return `Ngày tổ chức nằm ngoài thời gian tính cho điều kiện này: ${range}. Hoạt động có thể không được tính.`;
}
