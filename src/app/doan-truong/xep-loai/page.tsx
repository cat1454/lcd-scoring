import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";

export const metadata: Metadata = { title: "Xếp loại" };

export default function XepLoaiPage() {
  return (
    <>
      <PageHeader title="Xếp loại" />
      <PendingScreen />
    </>
  );
}
