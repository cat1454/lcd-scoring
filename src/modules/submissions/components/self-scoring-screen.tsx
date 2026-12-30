import { requirePageUser } from "@/modules/auth";

import { getCriteriaWithEntries } from "../queries";
import { SelfScoringForm } from "./self-scoring-form";

/** Màn tự chấm và gửi (wireframe 11). Đặt trong Suspense vì phải chờ phiên đăng nhập. */
export async function SelfScoringScreen() {
  await requirePageUser("lcd");
  const criteria = await getCriteriaWithEntries();

  if (criteria.length === 0) {
    return (
      <p className="rounded-xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
        Chưa có bộ tiêu chí cho năm học này.
      </p>
    );
  }
  return <SelfScoringForm criteria={criteria} />;
}
