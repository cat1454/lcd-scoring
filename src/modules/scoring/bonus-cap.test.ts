import { expect, test } from "vitest";
import {
  capBonusTotal,
  scoreAwardRank,
  scoreCappedPerItem,
  scoreCountTiers,
  scoreRatioTiers,
} from "./index";
import type {
  K2Params,
  K3Params,
  K7CategorizedParams,
  K7UniformParams,
  K8Params,
  ScoreResult,
} from "./index";

const DT1_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 5, maxPoints: 10 };
const DT2_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 7, maxPoints: 21 };
const DT3_PARAMS: K3Params = {
  type: "RATIO_TIERS",
  numerator: "participant_count",
  denominator: "assigned_count",
  maxPoints: 10,
  tiers: [
    { from: 100, points: 10 },
    { from: 70, to: 100, points: 7 },
    { from: 50, to: 70, points: 5 },
    { from: 30, to: 50, points: 3 },
    { from: 0, to: 30, points: 0 },
  ],
};
const DT4_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 3, maxPoints: 9 };
const DT5_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 2, maxPoints: 8 };
const DT6_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 1, maxPoints: 8 };
const DT7_PARAMS: K8Params = {
  type: "AWARD_RANK",
  pointsByRank: { first: 10, second: 7, third: 5, consolation: 3 },
  aggregation: "max",
  maxPoints: 10,
};
const DT8_PARAMS: K8Params = {
  type: "AWARD_RANK",
  pointsByRank: { first: 5, second: 4, third: 3, consolation: 2 },
  aggregation: "sum",
  maxPoints: 15,
};
const DT9_PARAMS: K8Params = {
  type: "AWARD_RANK",
  pointsByRank: { first: 4, second: 3, third: 2, consolation: 1 },
  aggregation: "sum",
  maxPoints: 15,
};
const DT10_PARAMS: K2Params = {
  type: "COUNT_TIERS",
  maxPoints: 9,
  tiers: [
    { from: 10, points: 9 },
    { from: 5, to: 10, points: 6 },
    { from: 0, to: 5, points: 0 },
  ],
};
const DT11_PARAMS: K2Params = {
  type: "COUNT_TIERS",
  maxPoints: 15,
  tiers: [
    { from: 10, points: 15 },
    { from: 5, to: 10, points: 10 },
    { from: 1, to: 5, points: 7 },
    { from: 0, to: 1, points: 0 },
  ],
};
const DT12_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 7, maxPoints: 15 };
const DT13_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 5, maxPoints: 15 };
const DT14_PARAMS: K7CategorizedParams = {
  type: "CAPPED_PER_ITEM",
  pointsByCategory: { individual: 2, team: 4 },
  maxPoints: 8,
};

function expectOkPoints(result: ScoreResult, expectedPoints: number): void {
  expect(result).toEqual({ ok: true, points: expectedPoints });
  if (result.ok) {
    expect(Object.is(result.points, expectedPoints)).toBe(true);
  }
}

function expectFailure(result: ScoreResult, messageFragment?: string): void {
  expect(result.ok).toBe(false);
  if (!result.ok && messageFragment) {
    expect(result.error).toContain(messageFragment);
  }
}

function requirePoints(result: ScoreResult): number {
  expect(result.ok).toBe(true);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.points;
}

function scoreAllFourteenAtMax(dt2Params: K7UniformParams = DT2_PARAMS): number[] {
  return [
    requirePoints(scoreCappedPerItem(DT1_PARAMS, { count: 2 })),
    requirePoints(scoreCappedPerItem(dt2Params, { count: 6 })),
    requirePoints(scoreRatioTiers(DT3_PARAMS, { numerator: 10, denominator: 10 })),
    requirePoints(scoreCappedPerItem(DT4_PARAMS, { count: 3 })),
    requirePoints(scoreCappedPerItem(DT5_PARAMS, { count: 4 })),
    requirePoints(scoreCappedPerItem(DT6_PARAMS, { count: 8 })),
    requirePoints(scoreAwardRank(DT7_PARAMS, { ranks: ["first"] })),
    requirePoints(scoreAwardRank(DT8_PARAMS, { ranks: ["first", "first", "first"] })),
    requirePoints(scoreAwardRank(DT9_PARAMS, { ranks: ["first", "first", "first", "second"] })),
    requirePoints(scoreCountTiers(DT10_PARAMS, { count: 10 })),
    requirePoints(scoreCountTiers(DT11_PARAMS, { count: 10 })),
    requirePoints(scoreCappedPerItem(DT12_PARAMS, { count: 3 })),
    requirePoints(scoreCappedPerItem(DT13_PARAMS, { count: 3 })),
    requirePoints(scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { individual: 2, team: 1 } })),
  ];
}

test("capBonusTotal: mảng rỗng, dưới trần, đúng bằng trần 168 và vượt trần 183 -> 168", () => {
  expectOkPoints(capBonusTotal([], 168), 0);
  expectOkPoints(capBonusTotal([10, 21, 10, 9], 168), 50);
  expectOkPoints(capBonusTotal([10, 21, 10, 9, 8, 8, 10, 15, 15, 9, 15, 15, 15, 8], 168), 168);
  expectOkPoints(capBonusTotal([100, 83], 168), 168);
});

test("capBonusTotal: áp dụng trần cấu hình động (0, 50, 100, 200, số thập phân) và chuẩn hóa -0", () => {
  expectOkPoints(capBonusTotal([], 0), 0);
  expectOkPoints(capBonusTotal([5, 10], 0), 0);
  expectOkPoints(capBonusTotal([30, 30], 50), 50);
  expectOkPoints(capBonusTotal([40, 50, 25], 100), 100);
  expectOkPoints(capBonusTotal([100, 83], 200), 183);
  expectOkPoints(capBonusTotal([120, 90], 200), 200);
  expectOkPoints(capBonusTotal([6.25, 6.25], 12.5), 12.5);
  expectOkPoints(capBonusTotal([7, 7], 12.5), 12.5);
  expectOkPoints(capBonusTotal([-0], 10), 0);
  expectOkPoints(capBonusTotal([], -0), 0);
  expectOkPoints(capBonusTotal([0], -0), 0);
});

test("capBonusTotal: từ chối bonusCap âm, NaN, Infinity hoặc sai kiểu", () => {
  const invalidCaps: unknown[] = [
    -1,
    -0.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    "168",
    null,
    undefined,
  ];
  for (const cap of invalidCaps) {
    expectFailure(capBonusTotal([10], cap as never), "bonusCap");
  }
});

test("capBonusTotal: từ chối itemScores không phải mảng hoặc chứa phần tử sai kèm đúng chỉ số", () => {
  for (const badList of [null, undefined, {}, 168, "10"]) {
    expectFailure(capBonusTotal(badList as never, 168), "itemScores");
  }
  expectFailure(capBonusTotal([10, -1], 168), "itemScores[1]");
  expectFailure(capBonusTotal([Number.NaN], 168), "itemScores[0]");
  expectFailure(capBonusTotal([5, 10, Number.POSITIVE_INFINITY], 168), "itemScores[2]");
  expectFailure(capBonusTotal([Number.NEGATIVE_INFINITY], 168), "itemScores[0]");
  expectFailure(capBonusTotal([5, "10" as never], 168), "itemScores[1]");
  expectFailure(capBonusTotal([undefined as never], 168), "itemScores[0]");
});

test("Bộ 14 mục thưởng — 8 mục K7 (DT1, DT2, DT4, DT5, DT6, DT12, DT13, DT14): đúng biên và vượt trần", () => {
  expectOkPoints(scoreCappedPerItem(DT1_PARAMS, { count: 2 }), 10);
  expectOkPoints(scoreCappedPerItem(DT1_PARAMS, { count: 3 }), 10);
  expectOkPoints(scoreCappedPerItem(DT2_PARAMS, { count: 3 }), 21);
  expectOkPoints(scoreCappedPerItem(DT2_PARAMS, { count: 5 }), 21);
  expectOkPoints(scoreCappedPerItem(DT4_PARAMS, { count: 3 }), 9);
  expectOkPoints(scoreCappedPerItem(DT4_PARAMS, { count: 4 }), 9);
  expectOkPoints(scoreCappedPerItem(DT5_PARAMS, { count: 4 }), 8);
  expectOkPoints(scoreCappedPerItem(DT5_PARAMS, { count: 5 }), 8);
  expectOkPoints(scoreCappedPerItem(DT6_PARAMS, { count: 8 }), 8);
  expectOkPoints(scoreCappedPerItem(DT6_PARAMS, { count: 10 }), 8);
  expectOkPoints(scoreCappedPerItem(DT12_PARAMS, { count: 2 }), 14);
  expectOkPoints(scoreCappedPerItem(DT12_PARAMS, { count: 3 }), 15);
  expectOkPoints(scoreCappedPerItem(DT13_PARAMS, { count: 3 }), 15);
  expectOkPoints(scoreCappedPerItem(DT13_PARAMS, { count: 4 }), 15);
  expectOkPoints(
    scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { individual: 2, team: 1 } }),
    8,
  );
  expectOkPoints(
    scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { individual: 2, team: 2 } }),
    8,
  );
});

test("Bộ 14 mục thưởng — 3 mục K8 (DT7, DT8, DT9): đúng biên và vượt trần từng mục", () => {
  expectOkPoints(scoreAwardRank(DT7_PARAMS, { ranks: ["first"] }), 10);
  expectOkPoints(scoreAwardRank(DT7_PARAMS, { ranks: ["first", "first"] }), 10);
  expectOkPoints(scoreAwardRank(DT8_PARAMS, { ranks: ["first", "first", "first"] }), 15);
  expectOkPoints(scoreAwardRank(DT8_PARAMS, { ranks: ["first", "first", "first", "third"] }), 15);
  expectOkPoints(scoreAwardRank(DT9_PARAMS, { ranks: ["first", "first", "first", "second"] }), 15);
  expectOkPoints(scoreAwardRank(DT9_PARAMS, { ranks: ["first", "first", "first", "first"] }), 15);
});

test("Bộ 14 mục thưởng — 2 mục K2 (DT10, DT11 theo L10): đúng biên và vượt trần", () => {
  expectOkPoints(scoreCountTiers(DT10_PARAMS, { count: 0 }), 0);
  expectOkPoints(scoreCountTiers(DT10_PARAMS, { count: 4 }), 0);
  expectOkPoints(scoreCountTiers(DT10_PARAMS, { count: 5 }), 6);
  expectOkPoints(scoreCountTiers(DT10_PARAMS, { count: 9 }), 6);
  expectOkPoints(scoreCountTiers(DT10_PARAMS, { count: 10 }), 9);
  expectOkPoints(scoreCountTiers(DT10_PARAMS, { count: 15 }), 9);

  expectOkPoints(scoreCountTiers(DT11_PARAMS, { count: 0 }), 0);
  expectOkPoints(scoreCountTiers(DT11_PARAMS, { count: 1 }), 7);
  expectOkPoints(scoreCountTiers(DT11_PARAMS, { count: 4 }), 7);
  expectOkPoints(scoreCountTiers(DT11_PARAMS, { count: 5 }), 10);
  expectOkPoints(scoreCountTiers(DT11_PARAMS, { count: 9 }), 10);
  expectOkPoints(scoreCountTiers(DT11_PARAMS, { count: 10 }), 15);
  expectOkPoints(scoreCountTiers(DT11_PARAMS, { count: 20 }), 15);
});

test("Bộ 14 mục thưởng — 1 mục K3 (DT3 theo L8): < 30% được 0, đúng biên các mốc và vượt 100%", () => {
  expectOkPoints(scoreRatioTiers(DT3_PARAMS, { numerator: 0, denominator: 100 }), 0);
  expectOkPoints(scoreRatioTiers(DT3_PARAMS, { numerator: 29, denominator: 100 }), 0);
  expectOkPoints(scoreRatioTiers(DT3_PARAMS, { numerator: 30, denominator: 100 }), 3);
  expectOkPoints(scoreRatioTiers(DT3_PARAMS, { numerator: 49, denominator: 100 }), 3);
  expectOkPoints(scoreRatioTiers(DT3_PARAMS, { numerator: 50, denominator: 100 }), 5);
  expectOkPoints(scoreRatioTiers(DT3_PARAMS, { numerator: 70, denominator: 100 }), 7);
  expectOkPoints(scoreRatioTiers(DT3_PARAMS, { numerator: 100, denominator: 100 }), 10);
  expectOkPoints(scoreRatioTiers(DT3_PARAMS, { numerator: 120, denominator: 100 }), 10);
});

test("Bộ 14 mục thưởng — tổng hợp qua capBonusTotal: đúng trần 168, trần cấu hình 100 và cắt tổng > 168", () => {
  const maxScores = scoreAllFourteenAtMax();
  expect(maxScores).toHaveLength(14);
  expect(maxScores.reduce((sum, score) => sum + score, 0)).toBe(168);

  expectOkPoints(capBonusTotal(maxScores, 168), 168);
  expectOkPoints(capBonusTotal(maxScores, 100), 100);

  const expandedDt2: K7UniformParams = {
    type: "CAPPED_PER_ITEM",
    pointsPerItem: 7,
    maxPoints: 36,
  };
  const scoresExceedingDefaultCap = scoreAllFourteenAtMax(expandedDt2);
  expect(scoresExceedingDefaultCap.reduce((sum, score) => sum + score, 0)).toBe(183);
  expectOkPoints(capBonusTotal(scoresExceedingDefaultCap, 168), 168);
});
