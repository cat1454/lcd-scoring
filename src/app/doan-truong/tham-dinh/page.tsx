import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";

export const metadata: Metadata = { title: "Thẩm định" };

export default function ThamDinhPage() {
  return (
    <>
      <PageHeader title="Thẩm định" />
      <PendingScreen />
    </>
  );
}
