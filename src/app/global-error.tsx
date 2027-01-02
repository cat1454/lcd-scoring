"use client";

import { ErrorScreen } from "@/components/layout/error-screen";
import { StandaloneStatus } from "@/components/layout/status-screen";

import "./globals.css";

/** Lỗi ở chính layout gốc: thay cả trang nên tự có thẻ html, body và tự nạp CSS. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <title>Chưa tải được trang</title>
        <StandaloneStatus>
          <ErrorScreen error={error} retry={retry} homeHref="/" />
        </StandaloneStatus>
      </body>
    </html>
  );
}
