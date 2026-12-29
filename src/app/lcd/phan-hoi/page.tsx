import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PendingScreen } from "@/components/layout/pending-screen";

export const metadata: Metadata = { title: "Phản hồi" };

export default function FeedbackPage() {
  return (
    <>
      <PageHeader title="Phản hồi" />
      <PendingScreen />
    </>
  );
}
