/**
 * Địa chỉ gốc của trang (ví dụ https://lcd.danangtoiiu.live), để ảnh xem trước có đường dẫn tuyệt đối khi gửi link
 * qua Zalo, Facebook. Đọc lúc build vì metadata của layout gốc được dựng sẵn. Thiếu hoặc sai thì trả undefined:
 * Next.js dùng địa chỉ mặc định, ảnh xem trước không hiện nhưng trang vẫn chạy.
 */
export function parseSiteUrl(value: string | undefined): URL | undefined {
  if (!value?.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return new URL(url.origin);
  } catch {
    console.warn(`SITE_URL không phải địa chỉ hợp lệ. Ảnh xem trước khi gửi link sẽ không hiện.`);
    return undefined;
  }
}
