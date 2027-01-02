import type { Metadata } from "next";
import { Suspense } from "react";

import { HistoryScreen } from "@/modules/ranking";

export const metadata: Metadata = { title: "Lịch sử" };

export default function HistoryPage({ searchParams }: PageProps<"/doan-truong/lich-su">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải lịch sử…</p>}>
      <HistoryScreen searchParams={searchParams} />
    </Suspense>
  );
}
