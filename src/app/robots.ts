import type { MetadataRoute } from "next";

/**
 * Hệ thống nội bộ: chỉ cho máy tìm kiếm đọc trang đăng nhập, để nó thấy header noindex và không đưa trang vào kết quả.
 * Chặn luôn trang đăng nhập thì máy tìm kiếm không đọc được noindex, link đã lộ ở đâu đó vẫn có thể hiện trong kết quả.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/dang-nhap", disallow: "/" },
  };
}
