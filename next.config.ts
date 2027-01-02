import type { NextConfig } from "next";

import { securityHeaderRules } from "./src/config/security-headers";

const nextConfig: NextConfig = {
  // Tạo bản chạy độc lập cho Docker image (xem Dockerfile).
  output: "standalone",
  // Không báo cho người ngoài biết máy chủ chạy Next.js.
  poweredByHeader: false,
  async headers() {
    return securityHeaderRules();
  },
  // exceljs kéo theo unzipper có lệnh require("@aws-sdk/client-s3") chỉ chạy khi đọc file trên S3; để Node nạp
  // exceljs lúc chạy thay vì gói vào bản build, nếu không Turbopack báo thiếu module dù hệ thống không dùng S3.
  serverExternalPackages: ["exceljs"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
