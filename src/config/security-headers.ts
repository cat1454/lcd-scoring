/** Một header HTTP theo dạng `headers()` trong next.config.ts nhận. */
export interface HeaderRule {
  source: string;
  has?: { type: "header"; key: string; value?: string }[];
  headers: { key: string; value: string }[];
}

/** Mọi đường dẫn, kể cả trang chuyển hướng và file tĩnh. */
const ALL_PATHS = "/:path*";
const HSTS_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

/** Header gửi cho mọi yêu cầu. Chỉnh ở đây để next.config.ts và test cùng đọc một chỗ. */
export const SECURITY_HEADERS: readonly { key: string; value: string }[] = [
  // Chặn trang khác nhúng hệ thống vào khung để lừa người đang đăng nhập bấm nút (công bố, đặt lại mật khẩu).
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // Như trên, cho trình duyệt cũ chưa hiểu frame-ancestors.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Bấm link minh chứng sang Drive thì Drive chỉ thấy tên miền, không thấy đường dẫn trong hệ thống.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Hệ thống nội bộ: không đưa trang nào vào kết quả tìm kiếm.
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

/**
 * Chỉ bật HSTS khi Nginx báo yêu cầu đến qua HTTPS, để chạy thử bằng http://127.0.0.1 trong máy không bị
 * trình duyệt nhớ và ép sang HTTPS.
 */
export const HSTS_HEADER = { key: "Strict-Transport-Security", value: `max-age=${HSTS_MAX_AGE_SECONDS}` };

export function securityHeaderRules(): HeaderRule[] {
  return [
    { source: ALL_PATHS, headers: [...SECURITY_HEADERS] },
    { source: ALL_PATHS, has: [{ type: "header", key: "x-forwarded-proto", value: "https" }], headers: [HSTS_HEADER] },
  ];
}
