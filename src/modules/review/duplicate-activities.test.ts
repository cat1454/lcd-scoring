import { describe, expect, it } from "vitest";

import { findDuplicateActivityWarnings } from "./duplicate-activities";
import type { ReviewActivity, ReviewItemActivities } from "./types";

const item = (
  code: string,
  label: string,
  countsActivityOnce: boolean,
  activities: ReviewActivity[],
): ReviewItemActivities => ({ code, label, countsActivityOnce, activities });

describe("findDuplicateActivityWarnings", () => {
  it("cảnh báo trùng theo mã hoạt động dù khác tên hoặc ngày", () => {
    const current = item("6.2", "Điều kiện 6.2", true, [
      { id: " act-1 ", name: " Công trình thanh niên ", heldOn: " 2026-11-20 " },
      { id: "act-2", name: "Hoạt động duy nhất", heldOn: "2027-04-01" },
    ]);
    const bonus = item("T2", "Thưởng Đổi mới sáng tạo", true, [{ id: "act-1", name: "Tên đã sửa", heldOn: "2026-11-21" }]);
    expect(findDuplicateActivityWarnings(current, [current, bonus])).toEqual([
      { activityId: "act-1", activityName: "Công trình thanh niên", heldOn: "2026-11-20", conflictingItemLabels: ["Thưởng Đổi mới sáng tạo"] },
    ]);
  });

  it("cảnh báo trùng theo ngày và tên chuẩn hóa (NFC/NFD, hoa thường, khoảng trắng)", () => {
    const current = item("6.2", "Điều kiện 6.2", true, [{ name: "  Hội   thảo  Khoa học ", heldOn: "2027-03-10" }]);
    const other = item("10.1", "Điều kiện 10.1", true, [
      { id: "act-khac", name: "hội thảo khoa học".normalize("NFD"), heldOn: " 2027-03-10 " },
    ]);
    expect(findDuplicateActivityWarnings(current, [current, other])).toEqual([
      { activityName: "Hội   thảo  Khoa học", heldOn: "2027-03-10", conflictingItemLabels: ["Điều kiện 10.1"] },
    ]);
  });

  it("không lặp nhãn trong cùng một mục và dùng mã mục khi nhãn rỗng", () => {
    const current = item("6.2", "Điều kiện 6.2", true, [{ id: "act-1", name: "Công trình", heldOn: "2026-11-20" }]);
    const bonus = item("T2", "Thưởng Đổi mới sáng tạo", true, [
      { id: "act-1", name: "Bản 1", heldOn: "2026-11-20" },
      { id: "act-1", name: "Bản 2", heldOn: "2026-11-21" },
    ]);
    const blankLabel = item("10.1", "   ", true, [{ id: "act-1", name: "Bản 3", heldOn: "2026-11-20" }]);
    expect(findDuplicateActivityWarnings(current, [current, bonus, blankLabel])).toEqual([
      { activityId: "act-1", activityName: "Công trình", heldOn: "2026-11-20", conflictingItemLabels: ["Thưởng Đổi mới sáng tạo", "10.1"] },
    ]);
  });

  it("bỏ qua chính mục đang mở và mục không áp quy tắc tính một lần", () => {
    const activity: ReviewActivity = { id: "act-1", name: "Hội thảo", heldOn: "2027-01-15" };
    const regular = item("6.2", "Điều kiện 6.2", true, [activity]);
    const exempt = item("14.6", "Điều kiện 14.6", false, [activity]);
    expect(findDuplicateActivityWarnings(regular, [regular, exempt])).toEqual([]);
    expect(findDuplicateActivityWarnings(exempt, [exempt, regular])).toEqual([]);
  });

  it("không cảnh báo khi dữ liệu định danh bị trống", () => {
    const regular = item("6.2", "Điều kiện 6.2", true, [
      { id: "   ", name: "   ", heldOn: "   " },
      { id: "act-1", name: "Hội thảo", heldOn: "2027-01-15" },
    ]);
    const blank = item("6.3", "Điều kiện 6.3", true, [
      { id: "", name: " ", heldOn: "" },
      { id: null, name: "Hội thảo", heldOn: "   " },
    ]);
    expect(findDuplicateActivityWarnings(blank, [blank, regular])).toEqual([]);
  });
});
