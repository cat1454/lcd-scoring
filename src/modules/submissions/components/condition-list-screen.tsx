import { requirePageUser } from "@/modules/auth";

import { countProgress, findCriterion, listConditions } from "../completeness";
import { getDossierContents } from "../queries";
import { ConditionList } from "./condition-list";
import { CriteriaNotReady } from "./criteria-not-ready";
import { ProgressPanel } from "./progress-panel";

interface ConditionListScreenProps {
  /** Tham số tieu-chi trên đường dẫn. */
  criterionCode: Promise<string | string[] | undefined>;
}

/** Danh sách điều kiện của LCĐ. Đặt trong Suspense vì phải chờ phiên đăng nhập và tham số trên đường dẫn. */
export async function ConditionListScreen({ criterionCode }: ConditionListScreenProps) {
  const user = await requirePageUser("lcd");
  const [contents, code] = await Promise.all([getDossierContents(user.unitId), criterionCode]);
  const selected = contents && findCriterion(contents.criteria, code);
  if (!selected) return <CriteriaNotReady />;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <ProgressPanel
        status={contents.status}
        progress={countProgress(contents.criteria.flatMap(listConditions))}
        criteria={contents.criteria}
        selectedCode={selected.code}
      />
      <ConditionList criterion={selected} />
    </div>
  );
}
