import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { parseSiteUrl } from "@/config/site-url";

import "./globals.css";

/** Font có đủ dấu tiếng Việt, cùng font với trang đăng nhập. */
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
});

const SITE_NAME = "Chấm điểm thi đua Liên chi đoàn";
const DESCRIPTION = "Chấm điểm thi đua Liên chi đoàn – Đoàn trường";

export const metadata: Metadata = {
  metadataBase: parseSiteUrl(process.env.SITE_URL),
  title: {
    default: "Hệ thống chấm điểm Liên chi đoàn",
    template: `%s | ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  // Thẻ xem trước khi gửi link qua Zalo, Messenger, Facebook; ảnh lấy từ opengraph-image.png cùng thư mục.
  openGraph: {
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: "Kê khai, tự chấm, thẩm định và công bố xếp loại thi đua Liên chi đoàn trên một hệ thống.",
    locale: "vi_VN",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`h-full antialiased ${beVietnamPro.variable}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
