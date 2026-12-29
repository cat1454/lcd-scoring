import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";
import { StepBar } from "@/components/layout/step-bar";
import { SAMPLE_CURRENT_STEPS } from "@/config/sample-session";

export const metadata: Metadata = { title: "Bộ tiêu chí" };

export default function LcdHomePage() {
  return (
    <>
      <PageHeader title="Bộ tiêu chí" description="Bước 2 · kê khai hoạt động và nộp link minh chứng cho từng điều kiện" />
      <StepBar currentStep={SAMPLE_CURRENT_STEPS.lcd} />
      <PendingScreen />
    </>
  );
}
