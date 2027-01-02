import type { Metadata } from "next";
import { Suspense } from "react";

import { ConditionListScreen } from "@/modules/submissions";

export const metadata: Metadata = { title: "Bộ tiêu chí" };

export default function LcdHomePage({ searchParams }: PageProps<"/lcd">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải danh sách điều kiện…</p>}>
      <ConditionListScreen criterionCode={searchParams.then((query) => query["tieu-chi"])} />
    </Suspense>
  );
}
