import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";

export const metadata: Metadata = { title: "Lịch sử" };

export default function HistoryPage() {
  return (
    <>
      <PageHeader title="Lịch sử" />
      <PendingScreen />
    </>
  );
}
