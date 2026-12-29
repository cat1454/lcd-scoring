import { countProgress, findCriterion, listConditions } from "../completeness";
import { getCriteriaWithEntries } from "../queries";
import { ConditionList } from "./condition-list";
import { ProgressPanel } from "./progress-panel";

interface ConditionListScreenProps {
  /** Tham số tieu-chi trên đường dẫn. */
  criterionCode: Promise<string | string[] | undefined>;
}

/** Danh sách điều kiện của LCĐ. Đặt trong Suspense vì phải chờ tham số trên đường dẫn. */
export async function ConditionListScreen({ criterionCode }: ConditionListScreenProps) {
  const [criteria, code] = await Promise.all([getCriteriaWithEntries(), criterionCode]);
  const selected = findCriterion(criteria, code);

  if (!selected) {
    return (
      <p className="rounded-xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
        Chưa có bộ tiêu chí cho năm học này.
      </p>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <ProgressPanel
        progress={countProgress(criteria.flatMap(listConditions))}
        criteria={criteria}
        selectedCode={selected.code}
      />
      <ConditionList criterion={selected} />
    </div>
  );
}
