import { BigNumber } from "@prisma/orm-postgres/runtime";
import { describe, expect, it } from "vitest";

import {
  describeAwardTitleRule,
  formatDisplayNumber,
  formatScore,
  toPercentWidth,
} from "./format";

const pts = (value: number | string) => new BigNumber(value);

describe("định dạng hiển thị kết quả", () => {
  it("định dạng số điểm nguyên, bỏ số 0 thừa và không làm tròn phần lẻ", () => {
    expect(formatScore(pts(128))).toBe("128");
    expect(formatScore(pts("80.00"))).toBe("80");
    expect(formatScore(pts("79.5"))).toBe("79,5");
    expect(formatScore(pts("12.34567"))).toBe("12,34567");
  });

  it("định dạng số thứ tự mục", () => {
    expect(formatDisplayNumber("TC1")).toBe("1");
    expect(formatDisplayNumber("TC1.ND3.2")).toBe("3.2");
    expect(formatDisplayNumber("DT14")).toBe("14");
  });

  it("tính phần trăm thanh trang trí và chặn trong khoảng 0 đến 100", () => {
    expect(toPercentWidth(pts(16), pts(32))).toBe(50);
    expect(toPercentWidth(pts(0), pts(32))).toBe(0);
    expect(toPercentWidth(pts(40), pts(32))).toBe(100);
    expect(toPercentWidth(pts(5), pts(0))).toBe(0);
  });
});

describe("describeAwardTitleRule", () => {
  const titles = [
    { name: "Liên chi đoàn Xuất sắc", minTotalScore: pts(90), quotaPercent: pts(25), quotaRounding: "down" as const },
    { name: "Liên chi đoàn Tiên tiến", minTotalScore: pts(90), quotaPercent: null, quotaRounding: null },
    { name: "Chưa đạt danh hiệu", minTotalScore: null, quotaPercent: null, quotaRounding: null },
  ];

  it("sinh câu mốc danh hiệu có giới hạn suất từ cấu hình", () => {
    expect(describeAwardTitleRule(titles[0], titles)).toBe(
      "Đạt từ 90 điểm trở lên và thuộc nhóm cao nhất, tối đa 25% số đơn vị đạt mốc, làm tròn xuống",
    );
  });

  it("sinh câu mốc danh hiệu theo ngưỡng điểm và danh hiệu không có mốc dưới", () => {
    expect(describeAwardTitleRule(titles[1], titles)).toBe("Từ 90 điểm trở lên là Liên chi đoàn Tiên tiến");
    expect(describeAwardTitleRule(titles[2], titles)).toBe("Dưới 90 điểm là Chưa đạt danh hiệu");
  });
});
