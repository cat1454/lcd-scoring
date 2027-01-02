import { BigNumber } from "@prisma/orm-postgres/runtime";
import { describe, expect, it } from "vitest";

import { computeTotalScore } from "./total-score";

const points = (...values: number[]) => values.map((value) => new BigNumber(value));

function compute(criteria: number[], bonuses: number[], deductions: number[], bonusCap = 168) {
  const { criteriaScore, bonusScore, deductionScore, totalScore } = computeTotalScore({
    criteria: points(...criteria), bonuses: points(...bonuses), deductions: points(...deductions), bonusCap: new BigNumber(bonusCap),
  });
  return [criteriaScore, bonusScore, deductionScore, totalScore].map(Number);
}

describe("computeTotalScore", () => {
  it("tổng = điểm bộ tiêu chí + điểm thưởng - điểm trừ", () => {
    expect(compute([60, 15], [7, 5], [2, 2])).toEqual([75, 12, 4, 83]);
  });

  it.each([
    ["dưới trần", [100, 67], 167],
    ["đúng trần", [100, 68], 168],
    ["vượt trần thì cắt ở trần", [100, 69], 168],
  ])("điểm thưởng %s", (_name, bonuses, expected) => {
    expect(compute([80], bonuses, [])).toEqual([80, expected, 0, 80 + expected]);
  });

  it("trần thưởng lấy từ cấu hình, trừ điểm sau khi đã cắt trần", () => {
    expect(compute([80], [60, 50], [2], 100)).toEqual([80, 100, 2, 178]);
  });

  it("chưa có điểm nào thì tổng là 0", () => {
    expect(compute([], [], [])).toEqual([0, 0, 0, 0]);
  });

  it("điểm trừ nhiều hơn điểm có thì tổng âm, không tự nâng lên 0", () => {
    expect(compute([1], [], [2])).toEqual([1, 0, 2, -1]);
  });

  it("cộng điểm lẻ không bị sai số", () => {
    expect(compute([0.1, 0.2], [0.7], [0.1])).toEqual([0.3, 0.7, 0.1, 0.9]);
  });

  it.each([
    ["điểm bộ tiêu chí âm", { criteria: points(-1) }],
    ["điểm thưởng không phải số", { bonuses: points(Number.NaN) }],
    ["điểm trừ âm", { deductions: points(-2) }],
    ["trần thưởng âm", { bonusCap: new BigNumber(-1) }],
  ])("báo lỗi khi %s", (_name, change) => {
    const input = { criteria: [], bonuses: [], deductions: [], bonusCap: new BigNumber(168) };
    expect(() => computeTotalScore({ ...input, ...change })).toThrow(RangeError);
  });
});
