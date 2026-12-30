import { isGoogleDriveLink } from "@/lib/minh-chung";

/** Không dùng URL.parse: hàm này chạy cả trên trình duyệt, bản cũ hơn chưa có. */
function parseUrl(value: string): URL | undefined {
  try {
    return new URL(value.trim());
  } catch {
    return undefined;
  }
}

/** Lý do không nhận link minh chứng; undefined là nhận. `existing` là các link đã có trong điều kiện. */
export function checkDriveLink(value: string, existing: string[]): string | undefined {
  if (!value.trim()) return "Dán link Google Drive vào ô này trước.";
  const url = parseUrl(value);
  if (!url) return "Đây không phải là link. Chép nguyên link từ Google Drive, bắt đầu bằng https://.";
  if (url.protocol !== "https:") return "Link phải bắt đầu bằng https://.";
  if (!isGoogleDriveLink(value)) {
    return `Link này thuộc ${url.hostname}, không phải Google Drive. Chỉ nhận link drive.google.com hoặc docs.google.com.`;
  }
  if (existing.some((other) => parseUrl(other)?.href === url.href)) return "Link này đã có trong điều kiện.";
  return undefined;
}

/** Lý do không nhận link bài đăng fanpage; undefined là nhận. Không bắt buộc là link Drive. */
export function checkPostLink(value: string): string | undefined {
  return parseUrl(value)?.protocol === "https:" ? undefined : "Link bài đăng phải bắt đầu bằng https://.";
}
