"use client";

import { ErrorScreen } from "@/components/layout/error-screen";
import { StandaloneStatus } from "@/components/layout/status-screen";

/** Lỗi ngoài khung menu, gồm cả lỗi khi dựng layout của hai khu vực (ví dụ CSDL không chạy). */
export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <StandaloneStatus>
      <ErrorScreen error={error} retry={retry} homeHref="/" />
    </StandaloneStatus>
  );
}
