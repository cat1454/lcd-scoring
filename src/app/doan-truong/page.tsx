import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";
import { STEPS } from "@/components/layout/step-bar";
import { SAMPLE_CURRENT_STEP } from "@/config/sample-session";

export const metadata: Metadata = { title: "Tổng quan" };

export default function DoanTruongHomePage() {
  const stepName = STEPS[SAMPLE_CURRENT_STEP - 1].label.toLowerCase();

  return (
    <>
      <PageHeader title="Tổng quan" description={`Đang ở bước ${SAMPLE_CURRENT_STEP}, ${stepName}`} />
      <PendingScreen />
    </>
  );
}
