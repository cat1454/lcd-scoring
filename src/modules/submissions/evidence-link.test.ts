import { afterEach, describe, expect, it, vi } from "vitest";

import { checkDriveLink, checkPostLink } from "./evidence-link";

const PLAN = "https://drive.google.com/file/d/ke-hoach/view";

describe("checkDriveLink", () => {
  it("nhận link Drive chưa có trong điều kiện", () => {
    expect(checkDriveLink(PLAN, [])).toBeUndefined();
    expect(checkDriveLink(`  ${PLAN} `, ["https://drive.google.com/drive/folders/khac"])).toBeUndefined();
  });

  it.each([
    ["để trống", "   ", /Dán link/],
    ["không phải link", "kế hoạch 27/7", /không phải là link/],
    ["http", "http://drive.google.com/file/d/a", /https:\/\//],
    ["tên miền giả", "https://drive.google.com.evil.com/a", /drive\.google\.com\.evil\.com/],
    ["trang khác", "https://www.facebook.com/lcd/posts/1", /www\.facebook\.com.*không phải Google Drive/],
  ])("từ chối kèm lý do: %s", (_case, link, reason) => {
    expect(checkDriveLink(link, [])).toMatch(reason);
  });

  it("từ chối link đã có, kể cả khi khác khoảng trắng hay chữ hoa ở tên miền", () => {
    for (const same of [PLAN, ` ${PLAN}`, PLAN.replace("drive.google", "Drive.Google")]) {
      expect(checkDriveLink(same, [PLAN])).toMatch(/đã có/);
    }
  });
});

describe("trình duyệt chưa có URL.parse", () => {
  afterEach(() => vi.restoreAllMocks());

  it("vẫn kiểm tra được link", () => {
    vi.spyOn(URL, "parse").mockImplementation(() => {
      throw new TypeError("URL.parse is not a function");
    });
    expect(checkDriveLink(PLAN, ["https://drive.google.com/file/d/khac"])).toBeUndefined();
    expect(checkDriveLink("kế hoạch", [])).toMatch(/không phải là link/);
    expect(checkPostLink("https://www.facebook.com/lcd/posts/1")).toBeUndefined();
  });
});

describe("checkPostLink", () => {
  it("nhận link https ở mọi trang, không bắt buộc là Drive", () => {
    expect(checkPostLink("https://www.facebook.com/lcd/posts/1")).toBeUndefined();
  });

  it.each(["http://www.facebook.com/lcd", "javascript:alert(1)", "facebook.com/lcd", "bài đăng"])(
    "từ chối %s",
    (link) => {
      expect(checkPostLink(link)).toMatch(/https:\/\//);
    },
  );
});
