import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";

export const metadata: Metadata = { title: "Kê khai điều kiện" };

export default function DeclareConditionPage() {
  return (
    <>
      <PageHeader title="Kê khai điều kiện" />
      <PendingScreen />
    </>
  );
}
