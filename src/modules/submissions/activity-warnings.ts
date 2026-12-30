import { getItemLabel } from "./item-label";
import type { Activity, ActivityPeriod, Condition } from "./types";

/** Một hoạt động đang gắn với một điều kiện hoặc mục thưởng. */
export interface ActivityUsage {
  activity: Activity;
  /** Nơi đang gắn, ví dụ "điều kiện 3.1". */
  itemLabel: string;
  countsActivityOnce: boolean;
}

type ActivityInput = Pick<Activity, "id" | "name" | "heldOn">;

/** Hoạt động LCĐ đã khai ở các điều kiện, mục thưởng khác mục đang mở. */
export function listActivityUsages(items: Condition[], currentCode: string): ActivityUsage[] {
  return items
    .filter(({ code }) => code !== currentCode)
    .flatMap((item) =>
      item.entry.activities.map((activity) => ({
        activity,
        itemLabel: getItemLabel(item),
        countsActivityOnce: item.countsActivityOnce,
      })),
    );
}

/** Hoạt động lấy từ điều kiện khác, nên không sửa được ở điều kiện đang mở. */
export interface SharedActivity {
  itemLabels: string[];
  /** Chưa có link bài đăng thì vẫn được bổ sung ở điều kiện đang mở. */
  hasPost: boolean;
}

export function getSharedActivity(id: string, usages: ActivityUsage[]): SharedActivity | undefined {
  const shared = usages.filter(({ activity }) => activity.id === id);
  if (shared.length === 0) return undefined;
  return {
    itemLabels: shared.map(({ itemLabel }) => itemLabel),
    hasPost: shared.some(({ activity }) => activity.postUrl),
  };
}

/** Bộ gõ có thể cho mã dựng sẵn hoặc tổ hợp, nhìn giống nhau nên phải đưa về một dạng. */
const normalizeName = (name: string) => name.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");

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
  const labels = usages
    .filter((usage) => usage.countsActivityOnce && isSameActivity(usage.activity, activity))
    .map(({ itemLabel }) => itemLabel);
  if (labels.length === 0) return undefined;
  return `Hoạt động này đang gắn với ${labels.join(", ")}. Mỗi hoạt động chỉ được tính một lần.`;
}

function checkHeldOn(condition: Condition, heldOn: string, period: ActivityPeriod): string | undefined {
  if (!heldOn) return undefined;
  const { activityStartsOn: startsOn = period.startsOn, activityEndsOn: endsOn = period.endsOn } = condition;
  // Dạng yyyy-mm-dd nên so theo chữ cũng là so theo ngày.
  if (startsOn <= heldOn && heldOn <= endsOn) return undefined;
  const range = `${formatDate(startsOn)} đến ${formatDate(endsOn)}`;
  return `Ngày tổ chức nằm ngoài thời gian tính cho ${getItemLabel(condition)}: ${range}. Hoạt động có thể không được tính.`;
}
