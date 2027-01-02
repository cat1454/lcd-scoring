import { PageHeader } from "@/components/layout/page-header";
import { requirePageUser } from "@/modules/auth";

import { countProgress, findCriterion, listConditions } from "../completeness";
import { getDossierContents } from "../queries";
import { formatSchoolYear } from "../school-year";
import { ConditionList } from "./condition-list";
import { CriteriaNotReady } from "./criteria-not-ready";
import { ProgressPanel } from "./progress-panel";

interface ConditionListScreenProps {
  /** Tham số tieu-chi trên đường dẫn. */
  criterionCode: Promise<string | string[] | undefined>;
}

/** Màn Bộ tiêu chí (wireframe 09). Đặt trong Suspense vì phải chờ phiên đăng nhập và tham số trên đường dẫn. */
export async function ConditionListScreen({ criterionCode }: ConditionListScreenProps) {
  const user = await requirePageUser("lcd");
  const [contents, code] = await Promise.all([getDossierContents(user.unitId), criterionCode]);
  const selected = contents && findCriterion(contents.criteria, code);
  if (!selected) {
    return (
      <>
        <PageHeader title="Bộ tiêu chí" />
        <CriteriaNotReady />
      </>
    );
  }

  const { status, criteria, period } = contents;
  const progress = countProgress(criteria.flatMap(listConditions));
  return (
    <>
      <PageHeader
        title={`Bộ tiêu chí năm học ${formatSchoolYear(period.schoolYear)}`}
        description="Bước 2 · kê khai hoạt động và nộp link minh chứng cho từng điều kiện"
      />
      <div className="grid items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <ProgressPanel status={status} progress={progress} criteria={criteria} selectedCode={selected.code} />
        <ConditionList criterion={selected} />
      </div>
    </>
  );
}
