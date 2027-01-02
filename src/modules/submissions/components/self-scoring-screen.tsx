import { requirePageUser } from "@/modules/auth";

import { getDossierContents } from "../queries";
import { toScoreGroups } from "../score-groups";
import { CriteriaNotReady } from "./criteria-not-ready";
import { SelfScoringForm } from "./self-scoring-form";

/** Màn tự chấm và gửi (wireframe 11). Đặt trong Suspense vì phải chờ phiên đăng nhập. */
export async function SelfScoringScreen() {
  const user = await requirePageUser("lcd");
  const contents = await getDossierContents(user.unitId);
  if (!contents) return <CriteriaNotReady />;
  const { status, criteria, bonus, period, withdrawal } = contents;
  return (
    <SelfScoringForm
      // Sang năm học mới thì bỏ phần đang nhập của năm cũ.
      key={period.schoolYear}
      status={status}
      period={period}
      withdrawal={withdrawal}
      groups={toScoreGroups(criteria, bonus)}
    />
  );
}
