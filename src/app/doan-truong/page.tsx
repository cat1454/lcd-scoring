import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";
import { StepBar, STEPS } from "@/components/layout/step-bar";
import { SAMPLE_CURRENT_STEPS } from "@/config/sample-session";

export const metadata: Metadata = { title: "Tổng quan" };

export default function DoanTruongHomePage() {
  const currentStep = SAMPLE_CURRENT_STEPS["doan-truong"];
  const stepName = STEPS[currentStep - 1].label.toLowerCase();

  return (
    <>
      <PageHeader title="Tổng quan" description={`Đang ở bước ${currentStep}, ${stepName}`} />
      <StepBar currentStep={currentStep} />
      <PendingScreen />
    </>
  );
}
