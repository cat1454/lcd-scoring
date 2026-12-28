import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";

export const metadata: Metadata = { title: "Thang điểm" };

export default function ThangDiemPage() {
  return (
    <>
      <PageHeader title="Thang điểm" />
      <PendingScreen />
    </>
  );
}
