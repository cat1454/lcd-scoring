import type { Metadata } from "next";
import { Suspense } from "react";

import { DeclarationScreen } from "@/modules/submissions";

export const metadata: Metadata = { title: "Kê khai hoạt động" };

export default function DeclareConditionPage({ searchParams }: PageProps<"/lcd/ke-khai">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải điều kiện…</p>}>
      <DeclarationScreen conditionCode={searchParams.then((query) => query["dieu-kien"])} />
    </Suspense>
  );
}
