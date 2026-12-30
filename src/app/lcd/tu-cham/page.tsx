import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { SelfScoringScreen } from "@/modules/submissions";

export const metadata: Metadata = { title: "Tự chấm và gửi" };

export default function SelfScoringPage() {
  return (
    <>
      <PageHeader
        title="Tự chấm và gửi"
        description="Bước 3 · nhập điểm tự chấm từng điều kiện, Ban Chấp hành họp xét rồi gửi lên Đoàn trường"
      />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải điểm tự chấm…</p>}>
        <SelfScoringScreen />
      </Suspense>
    </>
  );
}
