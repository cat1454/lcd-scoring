import { describe, expect, it } from "vitest";

import { findActiveItem, NAVIGATION } from "./navigation";

describe("NAVIGATION", () => {
  it("không có mục Phân công vì đã bỏ khỏi bản đầu", () => {
    expect(NAVIGATION["doan-truong"].map((item) => item.label)).toEqual([
      "Tổng quan",
      "Tài khoản Liên chi đoàn",
      "Thang điểm",
      "Thẩm định",
      "Xếp loại",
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

  it("không khớp đường dẫn của vai trò khác", () => {
    expect(findActiveItem("lcd", "/doan-truong/tham-dinh")).toBeUndefined();
  });
});
