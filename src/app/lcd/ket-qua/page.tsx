import type { Metadata } from "next";
import { Suspense } from "react";

import { UnitResultScreen } from "@/modules/ranking";

export const metadata: Metadata = { title: "Kết quả" };

export default function ResultPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải kết quả…</p>}>
      <UnitResultScreen />
    </Suspense>
  );
}
