import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tạo bản chạy độc lập cho Docker image (xem Dockerfile).
  output: "standalone",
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
