import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";
import { StepBar } from "@/components/layout/step-bar";

export const metadata: Metadata = { title: "Tổng quan" };

export default function DoanTruongHomePage() {
  return (
    <>
      <PageHeader title="Tổng quan" description="Đang ở bước 4, thẩm định và chấm điểm" />
      <StepBar currentStep={4} />
      <PendingScreen />
    </>
  );
}
