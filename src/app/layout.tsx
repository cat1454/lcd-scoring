import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

/** Font có đủ dấu tiếng Việt, cùng font với trang đăng nhập. */
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
});

export const metadata: Metadata = {
  title: {
    default: "Hệ thống chấm điểm Liên chi đoàn",
    template: "%s | Chấm điểm thi đua Liên chi đoàn",
  },
  description: "Chấm điểm thi đua Liên chi đoàn – Đoàn trường",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`h-full antialiased ${beVietnamPro.variable}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
