import type { Metadata } from "next";
import { Suspense } from "react";

import { RankingScreen } from "@/modules/ranking";

export const metadata: Metadata = { title: "Xếp loại" };

export default function RankingPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải bảng xếp loại…</p>}>
      <RankingScreen />
    </Suspense>
  );
}
