import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";

export const metadata: Metadata = { title: "Kết quả" };

export default function ResultPage() {
  return (
    <>
      <PageHeader title="Kết quả" />
      <PendingScreen />
    </>
  );
}
