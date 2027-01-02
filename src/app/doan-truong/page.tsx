import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";
import { STEPS } from "@/components/layout/step-bar";
import { requirePageUser } from "@/modules/auth";
import { getPeriodOverview } from "@/modules/criteria";

export const metadata: Metadata = { title: "Tổng quan" };

export default function DoanTruongHomePage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải tổng quan…</p>}>
      <DoanTruongOverview />
    </Suspense>
  );
}

async function DoanTruongOverview() {
  await requirePageUser("doan-truong");
  const { currentStep } = await getPeriodOverview();
  const step = STEPS[currentStep - 1];
  const description = step ? `Đang ở bước ${currentStep}, ${step.label.toLowerCase()}` : "Đã công bố xếp loại";

  return (
    <>
      <PageHeader title="Tổng quan" description={description} />
      <PendingScreen />
    </>
  );
}
