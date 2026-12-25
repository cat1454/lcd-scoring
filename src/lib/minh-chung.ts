/**
 * Minh chứng nộp bằng link Google Drive (quyết định ngày 25/12/2026).
 *
 * Đoàn trường tạo thư mục Drive và chia sẻ quyền cho từng LCĐ tải minh chứng lên.
 * LCĐ dán link file hoặc thư mục theo từng điều kiện; ứng dụng chỉ lưu link,
 * máy chủ không chứa file.
 */

/** Tên miền chấp nhận cho link minh chứng. */
const DRIVE_HOSTS = new Set(["drive.google.com", "docs.google.com"]);

/**
 * Kiểm tra đơn giản: link phải là https và thuộc Google Drive / Google Docs.
 * Không kiểm tra quyền xem; quyền do thư mục Drive của Đoàn trường quản lý.
 */
export function isGoogleDriveLink(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return false;
  }
  return url.protocol === "https:" && DRIVE_HOSTS.has(url.hostname);
}
