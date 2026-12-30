import { describe, expect, it } from "vitest";

import { isGoogleDriveLink } from "./minh-chung";

describe("isGoogleDriveLink", () => {
  it.each([
    ["file trên Drive", "https://drive.google.com/file/d/abc/view?usp=sharing"],
    ["thư mục trên Drive", "https://drive.google.com/drive/folders/abc"],
    ["tài liệu Google Docs", "https://docs.google.com/document/d/abc/edit"],
    ["có khoảng trắng hai đầu", "  https://drive.google.com/file/d/abc/view\n"],
    ["tên miền viết hoa", "https://DRIVE.google.com/file/d/abc/view"],
  ])("nhận %s", (_case, link) => {
    expect(isGoogleDriveLink(link)).toBe(true);
  });

  it.each([
    ["http không mã hóa", "http://drive.google.com/file/d/abc/view"],
    ["tên miền giả có đuôi khác", "https://drive.google.com.evil.com/file/d/abc"],
    ["tên miền giả có đầu khác", "https://evil-drive.google.com/file/d/abc"],
    ["tên miền thật nằm ở phần tài khoản", "https://drive.google.com@evil.com/file/d/abc"],
    ["tên miền thật nằm ở đường dẫn", "https://evil.com/drive.google.com"],
    ["trang khác của Google", "https://www.google.com/drive"],
    ["link chạy mã", "javascript:alert('drive.google.com')"],
    ["thiếu https", "drive.google.com/file/d/abc/view"],
    ["chuỗi không phải link", "kế hoạch đã duyệt"],
    ["chuỗi rỗng", ""],
  ])("từ chối %s", (_case, link) => {
    expect(isGoogleDriveLink(link)).toBe(false);
  });
});
