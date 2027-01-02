"use client";

import { ErrorScreen } from "@/components/layout/error-screen";

/** Lỗi trong một trang của khu vực; menu vẫn giữ để chuyển sang trang khác. */
export default function AreaError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} homeHref="/doan-truong" />;
}
