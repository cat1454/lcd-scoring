import { requirePageUser } from "@/modules/auth";

import { getBonusWithEntries, getCriteriaWithEntries } from "../queries";
import { toScoreGroups } from "../score-groups";
import { SelfScoringForm } from "./self-scoring-form";

/** Màn tự chấm và gửi (wireframe 11). Đặt trong Suspense vì phải chờ phiên đăng nhập. */
export async function SelfScoringScreen() {
  await requirePageUser("lcd");
  const [criteria, bonus] = await Promise.all([getCriteriaWithEntries(), getBonusWithEntries()]);

  if (criteria.length === 0) {
    return (
      <p className="rounded-xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
        Chưa có bộ tiêu chí cho năm học này.
      </p>
    );
  }
  return <SelfScoringForm groups={toScoreGroups(criteria, bonus)} />;
}
