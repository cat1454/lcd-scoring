import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Hệ thống chấm điểm Liên chi đoàn",
    template: "%s | Chấm điểm thi đua Liên chi đoàn",
  },
  description: "Chấm điểm thi đua Liên chi đoàn – Đoàn trường",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
