import { describe, expect, it } from "vitest";

import { findActiveItem, groupNavigation, NAVIGATION } from "./navigation";

describe("NAVIGATION", () => {
  it("không có mục Phân công vì đã bỏ khỏi bản đầu", () => {
    expect(NAVIGATION["doan-truong"].map((item) => item.label)).toEqual([
      "Tổng quan",
      "Thẩm định",
      "Xếp loại",
      "Thang điểm",
      "Tài khoản Liên chi đoàn",
      "Lịch sử",
    ]);
  });

  it("menu LCĐ có đủ 4 mục", () => {
    expect(NAVIGATION.lcd.map((item) => item.label)).toEqual([
      "Bộ tiêu chí",
      "Tự chấm và gửi",
      "Phản hồi",
      "Kết quả",
    ]);
  });
});

describe("findActiveItem", () => {
  it("chọn trang đầu khi đường dẫn đúng bằng trang đầu", () => {
    expect(findActiveItem("lcd", "/lcd")?.label).toBe("Bộ tiêu chí");
  });

  it("chọn đúng mục, không chọn nhầm trang đầu", () => {
    expect(findActiveItem("doan-truong", "/doan-truong/tham-dinh")?.label).toBe("Thẩm định");
  });

  it("giữ mục cha khi mở trang con", () => {
    expect(findActiveItem("doan-truong", "/doan-truong/tham-dinh/lcd-dien")?.label).toBe("Thẩm định");
  });

  it("không khớp khi chỉ trùng phần đầu của tên", () => {
    expect(findActiveItem("doan-truong", "/doan-truong/tham-dinh-khac")).toBeUndefined();
  });

  it("giữ mục Bộ tiêu chí khi mở trang kê khai", () => {
    expect(findActiveItem("lcd", "/lcd/ke-khai")?.label).toBe("Bộ tiêu chí");
  });

  it("không khớp đường dẫn của vai trò khác", () => {
    expect(findActiveItem("lcd", "/doan-truong/tham-dinh")).toBeUndefined();
  });
});

describe("groupNavigation", () => {
  it("gom menu Đoàn trường thành 3 nhóm theo thứ tự", () => {
    expect(groupNavigation("doan-truong").map(({ group, items }) => [group, items.length])).toEqual([
      ["Điều hành", 3],
      ["Thiết lập", 2],
      ["Lưu trữ", 1],
    ]);
  });

  it("menu LCĐ chỉ có một nhóm", () => {
    expect(groupNavigation("lcd").map(({ group }) => group)).toEqual(["Hồ sơ năm nay"]);
  });
});
