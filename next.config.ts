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
