import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";

export const metadata: Metadata = { title: "Tự chấm và gửi" };

export default function TuChamPage() {
  return (
    <>
      <PageHeader title="Tự chấm và gửi" />
      <PendingScreen />
    </>
  );
}
