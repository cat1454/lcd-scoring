import type { Metadata } from "next";
import { Suspense } from "react";

import { FeedbackScreen } from "@/modules/submissions";

export const metadata: Metadata = { title: "Phản hồi" };

export default function FeedbackPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải phản hồi…</p>}>
      <FeedbackScreen />
    </Suspense>
  );
}
