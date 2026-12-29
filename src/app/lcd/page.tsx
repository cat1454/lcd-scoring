import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { StepBar } from "@/components/layout/step-bar";
import { SAMPLE_CURRENT_STEPS, SAMPLE_YEARS } from "@/config/sample-session";
import { ConditionListScreen } from "@/modules/submissions";

export const metadata: Metadata = { title: "Bộ tiêu chí" };

export default function LcdHomePage({ searchParams }: PageProps<"/lcd">) {
  return (
    <>
      <PageHeader
        title={`Bộ tiêu chí năm học ${SAMPLE_YEARS[0]}`}
        description="Bước 2 · kê khai hoạt động và nộp link minh chứng cho từng điều kiện"
      />
      <StepBar currentStep={SAMPLE_CURRENT_STEPS.lcd} />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải danh sách điều kiện…</p>}>
        <ConditionListScreen criterionCode={searchParams.then((query) => query["tieu-chi"])} />
      </Suspense>
    </>
  );
}
