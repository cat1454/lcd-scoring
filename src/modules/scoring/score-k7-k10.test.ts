import { expect, test } from "vitest";
import {
  scoreAwardRank,
  scoreCappedPerItem,
  scoreManualEntry,
  scoreQualitativeLevel,
  scoreViolationDeduction,
} from "./index";
import type {
  K10Params,
  K7CategorizedParams,
  K7UniformParams,
  K8Params,
  K9Params,
  ManualEntryParams,
  ScoreResult,
} from "./index";

const DT1_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 5, maxPoints: 10 };
const DT2_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 7, maxPoints: 21 };
const DT4_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 3, maxPoints: 9 };
const DT5_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 2, maxPoints: 8 };
const DT6_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 1, maxPoints: 8 };
const DT12_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 7, maxPoints: 15 };
const DT13_PARAMS: K7UniformParams = { type: "CAPPED_PER_ITEM", pointsPerItem: 5, maxPoints: 15 };
const DT14_PARAMS: K7CategorizedParams = {
  type: "CAPPED_PER_ITEM",
  pointsByCategory: { individual: 2, team: 4 },
  maxPoints: 8,
};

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

const TC3_ND9_1_PARAMS: K9Params = {
  type: "QUALITATIVE_LEVEL",
  maxPoints: 3,
  levels: [
    {
      code: "verified_result",
      points: 3,
      description:
        "Có tổ chức và có kết quả cụ thể: có danh sách người tham gia và ít nhất 01 kết quả kiểm chứng được",
    },
    {
      code: "paper_only",
      points: 2,
      description: "Chỉ có kế hoạch, thư ngỏ hoặc share bài",
    },
    {
      code: "not_met",
      points: 0,
      description: "Không đạt điều kiện",
    },
  ],
};

const TRU1_PARAMS: K10Params = { type: "VIOLATION_DEDUCTION", pointsPerViolation: 2 };
const MANUAL_5_PARAMS: ManualEntryParams = { type: "MANUAL_ENTRY", maxPoints: 5 };
const MANUAL_ZERO_PARAMS: ManualEntryParams = { type: "MANUAL_ENTRY", maxPoints: 0 };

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

test("K7 (DT1, DT2, DT4, DT5, DT6, DT13): chấm đúng mốc 0, sát trần, đúng trần và vượt trần", () => {
  const cases: Array<{
    params: K7UniformParams;
    below: [number, number];
    exact: [number, number];
    over: number;
  }> = [
    { params: DT1_PARAMS, below: [1, 5], exact: [2, 10], over: 3 },
    { params: DT2_PARAMS, below: [2, 14], exact: [3, 21], over: 4 },
    { params: DT4_PARAMS, below: [2, 6], exact: [3, 9], over: 5 },
    { params: DT5_PARAMS, below: [3, 6], exact: [4, 8], over: 6 },
    { params: DT6_PARAMS, below: [7, 7], exact: [8, 8], over: 12 },
    { params: DT13_PARAMS, below: [2, 10], exact: [3, 15], over: 4 },
  ];

  for (const item of cases) {
    expectOkPoints(scoreCappedPerItem(item.params, { count: 0 }), 0);
    expectOkPoints(scoreCappedPerItem(item.params, { count: -0 }), 0);
    expectOkPoints(scoreCappedPerItem(item.params, { count: item.below[0] }), item.below[1]);
    expectOkPoints(scoreCappedPerItem(item.params, { count: item.exact[0] }), item.exact[1]);
    expectOkPoints(scoreCappedPerItem(item.params, { count: item.over }), item.params.maxPoints);
  }
});

test("K7 (DT12): trần 15 không chia hết cho đơn giá 7 — 2 đạt 14, 3 vượt trần cắt còn 15", () => {
  expectOkPoints(scoreCappedPerItem(DT12_PARAMS, { count: 0 }), 0);
  expectOkPoints(scoreCappedPerItem(DT12_PARAMS, { count: 1 }), 7);
  expectOkPoints(scoreCappedPerItem(DT12_PARAMS, { count: 2 }), 14);
  expectOkPoints(scoreCappedPerItem(DT12_PARAMS, { count: 3 }), 15);
  expectOkPoints(scoreCappedPerItem(DT12_PARAMS, { count: 5 }), 15);
});

test("K7 (DT14): đơn giá theo loại individual/team, chấp nhận {} và cắt vượt trần 8", () => {
  expectOkPoints(scoreCappedPerItem(DT14_PARAMS, { countsByCategory: {} }), 0);
  expectOkPoints(
    scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { individual: -0, team: 0 } }),
    0,
  );
  expectOkPoints(scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { individual: 3 } }), 6);
  expectOkPoints(scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { individual: 4 } }), 8);
  expectOkPoints(scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { individual: 5 } }), 8);
  expectOkPoints(scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { team: 1 } }), 4);
  expectOkPoints(scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { team: 2 } }), 8);
  expectOkPoints(scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { team: 3 } }), 8);
  expectOkPoints(
    scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { individual: 1, team: 1 } }),
    6,
  );
  expectOkPoints(
    scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { individual: 2, team: 1 } }),
    8,
  );
  expectOkPoints(
    scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { individual: 3, team: 2 } }),
    8,
  );
});

test("K7: từ chối đầu vào trộn cả hai trường, thiếu cả hai trường hoặc sai chế độ", () => {
  expectFailure(
    scoreCappedPerItem(DT1_PARAMS, {
      count: 1,
      countsByCategory: { individual: 1 },
    } as never),
    "Không được truyền đồng thời count và countsByCategory.",
  );
  expectFailure(
    scoreCappedPerItem(DT1_PARAMS, {} as never),
    "Phải truyền count (khi cấu hình pointsPerItem) hoặc countsByCategory",
  );
  expectFailure(
    scoreCappedPerItem(DT1_PARAMS, { countsByCategory: { individual: 1 } }),
    "Quy tắc dùng pointsPerItem nên cần truyền trường count.",
  );
  expectFailure(
    scoreCappedPerItem(DT14_PARAMS, { count: 2 }),
    "Quy tắc dùng pointsByCategory nên cần truyền trường countsByCategory.",
  );
});

test("K7: từ chối count và countsByCategory không hợp lệ, loại lạ và khóa prototype", () => {
  for (const invalidCount of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, "2", null]) {
    expectFailure(scoreCappedPerItem(DT1_PARAMS, { count: invalidCount as never }), "count");
  }
  for (const badMap of [null, [], 10, "team", new Date()]) {
    expectFailure(
      scoreCappedPerItem(DT14_PARAMS, { countsByCategory: badMap as never }),
      "countsByCategory",
    );
  }
  expectFailure(
    scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { unknown: 1 } }),
    "unknown",
  );
  expectFailure(
    scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { toString: 1 } }),
    "toString",
  );
  expectFailure(
    scoreCappedPerItem(DT14_PARAMS, { countsByCategory: { constructor: 1 } }),
    "constructor",
  );
  const protoCounts = JSON.parse('{"__proto__": 1}') as Record<string, number>;
  expectFailure(scoreCappedPerItem(DT14_PARAMS, { countsByCategory: protoCounts }), "__proto__");
  for (const invalidQty of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, "1"]) {
    expectFailure(
      scoreCappedPerItem(DT14_PARAMS, {
        countsByCategory: { individual: invalidQty as never },
      }),
      "individual",
    );
  }
});

test("K8 (DT7 — chế độ max, trần 10 theo Q2/L7): lấy điểm giải cao nhất, nhiều giải Nhất vẫn 10", () => {
  expectOkPoints(scoreAwardRank(DT7_PARAMS, { ranks: [] }), 0);
  expectOkPoints(scoreAwardRank(DT7_PARAMS, { ranks: ["consolation"] }), 3);
  expectOkPoints(scoreAwardRank(DT7_PARAMS, { ranks: ["third"] }), 5);
  expectOkPoints(scoreAwardRank(DT7_PARAMS, { ranks: ["second"] }), 7);
  expectOkPoints(scoreAwardRank(DT7_PARAMS, { ranks: ["first"] }), 10);
  expectOkPoints(scoreAwardRank(DT7_PARAMS, { ranks: ["second", "third"] }), 7);
  expectOkPoints(scoreAwardRank(DT7_PARAMS, { ranks: ["consolation", "third", "second"] }), 7);
  expectOkPoints(scoreAwardRank(DT7_PARAMS, { ranks: ["first", "first", "second"] }), 10);
});

test("K8 (DT8 — chế độ sum, trần 15): từng hạng đơn, cộng dồn sát trần, đúng trần và vượt trần", () => {
  expectOkPoints(scoreAwardRank(DT8_PARAMS, { ranks: [] }), 0);
  expectOkPoints(scoreAwardRank(DT8_PARAMS, { ranks: ["first"] }), 5);
  expectOkPoints(scoreAwardRank(DT8_PARAMS, { ranks: ["second"] }), 4);
  expectOkPoints(scoreAwardRank(DT8_PARAMS, { ranks: ["third"] }), 3);
  expectOkPoints(scoreAwardRank(DT8_PARAMS, { ranks: ["consolation"] }), 2);
  expectOkPoints(scoreAwardRank(DT8_PARAMS, { ranks: ["first", "first", "second"] }), 14);
  expectOkPoints(scoreAwardRank(DT8_PARAMS, { ranks: ["first", "first", "first"] }), 15);
  expectOkPoints(
    scoreAwardRank(DT8_PARAMS, { ranks: ["first", "first", "first", "consolation"] }),
    15,
  );
  expectOkPoints(
    scoreAwardRank(DT8_PARAMS, { ranks: ["first", "second", "third", "consolation", "first"] }),
    15,
  );
});

test("K8 (DT9 — chế độ sum, trần 15): từng hạng đơn, cộng dồn sát trần, đúng trần và vượt trần", () => {
  expectOkPoints(scoreAwardRank(DT9_PARAMS, { ranks: [] }), 0);
  expectOkPoints(scoreAwardRank(DT9_PARAMS, { ranks: ["first"] }), 4);
  expectOkPoints(scoreAwardRank(DT9_PARAMS, { ranks: ["second"] }), 3);
  expectOkPoints(scoreAwardRank(DT9_PARAMS, { ranks: ["third"] }), 2);
  expectOkPoints(scoreAwardRank(DT9_PARAMS, { ranks: ["consolation"] }), 1);
  expectOkPoints(
    scoreAwardRank(DT9_PARAMS, { ranks: ["first", "first", "first", "third"] }),
    14,
  );
  expectOkPoints(
    scoreAwardRank(DT9_PARAMS, { ranks: ["first", "first", "first", "second"] }),
    15,
  );
  expectOkPoints(
    scoreAwardRank(DT9_PARAMS, { ranks: ["first", "first", "first", "first"] }),
    15,
  );
});

test("K8: từ chối ranks không phải mảng, hạng lạ, khóa prototype và phần tử sai kiểu", () => {
  for (const badRanks of [null, undefined, "first", {}, 123]) {
    expectFailure(scoreAwardRank(DT7_PARAMS, { ranks: badRanks as never }), "ranks");
  }
  const invalidEntries: unknown[] = [
    "gold",
    "toString",
    "constructor",
    "__proto__",
    1,
    null,
    undefined,
  ];
  for (const entry of invalidEntries) {
    expectFailure(scoreAwardRank(DT8_PARAMS, { ranks: [entry as never] }), "ranks[0]");
  }
  expectFailure(scoreAwardRank(DT8_PARAMS, { ranks: ["first", "invalid" as never] }), "ranks[1]");
});

test("K9 (TC3.ND9.1 — C4): chấm đúng null, not_met, paper_only, verified_result và từ chối mã lạ", () => {
  expectOkPoints(scoreQualitativeLevel(TC3_ND9_1_PARAMS, { levelCode: null }), 0);
  expectOkPoints(scoreQualitativeLevel(TC3_ND9_1_PARAMS, { levelCode: "not_met" }), 0);
  expectOkPoints(scoreQualitativeLevel(TC3_ND9_1_PARAMS, { levelCode: "paper_only" }), 2);
  expectOkPoints(scoreQualitativeLevel(TC3_ND9_1_PARAMS, { levelCode: "verified_result" }), 3);
  expectFailure(
    scoreQualitativeLevel(TC3_ND9_1_PARAMS, { levelCode: "unknown_level" }),
    'Mã mức định tính "unknown_level" không tồn tại trong cấu hình quy tắc.',
  );
  expectFailure(
    scoreQualitativeLevel(TC3_ND9_1_PARAMS, { levelCode: " verified_result " }),
    "không tồn tại",
  );
});

test("K9: từ chối levelCode rỗng, chỉ khoảng trắng, số hoặc undefined", () => {
  for (const badCode of ["", "   ", 123, undefined, {}]) {
    expectFailure(
      scoreQualitativeLevel(TC3_ND9_1_PARAMS, { levelCode: badCode as never }),
      "Trường levelCode phải là mã mức không rỗng hoặc null.",
    );
  }
});

test("K10 (TRU1 và cấu hình động): tính điểm trừ, hỗ trợ thập phân và chặn tràn Infinity", () => {
  expectOkPoints(scoreViolationDeduction(TRU1_PARAMS, { violations: 0 }), 0);
  expectOkPoints(scoreViolationDeduction(TRU1_PARAMS, { violations: -0 }), 0);
  expectOkPoints(scoreViolationDeduction(TRU1_PARAMS, { violations: 1 }), 2);
  expectOkPoints(scoreViolationDeduction(TRU1_PARAMS, { violations: 3 }), 6);
  expectOkPoints(scoreViolationDeduction(TRU1_PARAMS, { violations: 10 }), 20);

  const decimalParams: K10Params = { type: "VIOLATION_DEDUCTION", pointsPerViolation: 1.5 };
  expectOkPoints(scoreViolationDeduction(decimalParams, { violations: 0 }), 0);
  expectOkPoints(scoreViolationDeduction(decimalParams, { violations: 1 }), 1.5);
  expectOkPoints(scoreViolationDeduction(decimalParams, { violations: 3 }), 4.5);

  const hugeParams: K10Params = { type: "VIOLATION_DEDUCTION", pointsPerViolation: 1e308 };
  expectOkPoints(scoreViolationDeduction(hugeParams, { violations: 0 }), 0);
  expectFailure(
    scoreViolationDeduction(hugeParams, { violations: 2 }),
    "Điểm trừ vượt giới hạn số hữu hạn.",
  );
});

test("K10: từ chối violations âm, thập phân, NaN, Infinity hoặc sai kiểu", () => {
  const invalidValues: unknown[] = [
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    "2",
    null,
    undefined,
  ];
  for (const value of invalidValues) {
    expectFailure(scoreViolationDeduction(TRU1_PARAMS, { violations: value as never }), "violations");
  }
});

test("MANUAL_ENTRY: nhận 0, số nguyên, điểm lẻ, đúng trần, trần 0 và từ chối nhập vượt trần", () => {
  expectOkPoints(scoreManualEntry(MANUAL_5_PARAMS, { points: 0 }), 0);
  expectOkPoints(scoreManualEntry(MANUAL_5_PARAMS, { points: -0 }), 0);
  expectOkPoints(scoreManualEntry(MANUAL_5_PARAMS, { points: 3 }), 3);
  expectOkPoints(scoreManualEntry(MANUAL_5_PARAMS, { points: 2.5 }), 2.5);
  expectOkPoints(scoreManualEntry(MANUAL_5_PARAMS, { points: 5 }), 5);
  expectOkPoints(scoreManualEntry(MANUAL_ZERO_PARAMS, { points: 0 }), 0);

  expectFailure(
    scoreManualEntry(MANUAL_ZERO_PARAMS, { points: 0.1 }),
    "Điểm nhập trực tiếp (0.1) không được vượt trần (0).",
  );
  expectFailure(
    scoreManualEntry(MANUAL_5_PARAMS, { points: 5.5 }),
    "Điểm nhập trực tiếp (5.5) không được vượt trần (5).",
  );
});

test("MANUAL_ENTRY: từ chối points âm, NaN, Infinity hoặc sai kiểu", () => {
  const invalidPoints: unknown[] = [
    -0.1,
    -5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    "3",
    null,
    undefined,
  ];
  for (const value of invalidPoints) {
    expectFailure(scoreManualEntry(MANUAL_5_PARAMS, { points: value as never }), "points");
  }
});

test("K7–K10 và MANUAL_ENTRY: từ chối tham số null, không hợp lệ hoặc sai loại quy tắc", () => {
  const wrongType = { type: "PASS_FAIL", points: 3 };
  const invalidParams = [null, { type: "UNKNOWN" }, wrongType];

  for (const badParams of invalidParams) {
    expectFailure(scoreCappedPerItem(badParams as never, { count: 1 }));
    expectFailure(scoreAwardRank(badParams as never, { ranks: ["first"] }));
    expectFailure(scoreQualitativeLevel(badParams as never, { levelCode: null }));
    expectFailure(scoreViolationDeduction(badParams as never, { violations: 1 }));
    expectFailure(scoreManualEntry(badParams as never, { points: 1 }));
  }
});

test("K7–K10 và MANUAL_ENTRY: từ chối dữ liệu đầu vào không phải đối tượng thuần", () => {
  const nonObjects: unknown[] = [null, undefined, 1, "text", [], new Date()];

  for (const badInput of nonObjects) {
    expectFailure(scoreCappedPerItem(DT1_PARAMS, badInput as never), "K7");
    expectFailure(scoreAwardRank(DT7_PARAMS, badInput as never), "K8");
    expectFailure(scoreQualitativeLevel(TC3_ND9_1_PARAMS, badInput as never), "K9");
    expectFailure(scoreViolationDeduction(TRU1_PARAMS, badInput as never), "K10");
    expectFailure(scoreManualEntry(MANUAL_5_PARAMS, badInput as never), "MANUAL_ENTRY");
  }
});
