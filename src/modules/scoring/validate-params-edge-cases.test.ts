import { expect, test } from "vitest";
import { validateScoringParams } from "./index";
import type { ScoringParams } from "./index";

function expectInvalidPaths(input: unknown, expectedPaths: string[]): void {
  const result = validateScoringParams(input);
  expect(result.valid).toBe(false);
  if (result.valid) return;
  const actualPaths = result.errors.map((error) => error.path);
  for (const path of expectedPaths) {
    expect(actualPaths).toContain(path);
  }
}

function createValidSamples(): ScoringParams[] {
  return [
    { type: "PASS_FAIL", points: 5 },
    { type: "COUNT_TIERS", maxPoints: 5, tiers: [{ from: 1, points: 5 }] },
    {
      type: "RATIO_TIERS",
      numerator: "participant_count",
      denominator: "member_count",
      maxPoints: 5,
      tiers: [{ from: 50, points: 5 }],
    },
    {
      type: "PARTICIPATION_MODE",
      maxPoints: 10,
      modes: { self_organized: { type: "PASS_FAIL", points: 10, evidence: [] } },
    },
    {
      type: "UNIT_SIZE_TIERS",
      maxPoints: 5,
      grouping: { attribute: "member_count", cutoffDate: "period_open_date" },
      numerator: "participant_count",
      denominator: "member_count",
      groups: [{ condition: { operator: ">=", threshold: 1000 }, tiers: [{ from: 10, points: 5 }] }],
    },
    { type: "POINTS_BY_OCCURRENCE", pointsByOccurrence: [1, 2], maxPoints: 3 },
    { type: "CAPPED_PER_ITEM", pointsPerItem: 2, maxPoints: 10 },
    {
      type: "AWARD_RANK",
      pointsByRank: { first: 10, second: 7, third: 5, consolation: 3 },
      aggregation: "max",
      maxPoints: 10,
    },
    {
      type: "QUALITATIVE_LEVEL",
      maxPoints: 3,
      levels: [{ code: "level_1", description: "Mức 1", points: 3 }],
    },
    { type: "VIOLATION_DEDUCTION", pointsPerViolation: 2 },
    { type: "MANUAL_ENTRY", maxPoints: 10 },
  ];
}

test("từ chối đầu vào phi JSON (Date, Map, Set, RegExp) ở cấp gốc và countingRule", () => {
  expectInvalidPaths(new Date(), [""]);
  expectInvalidPaths(new Map(), [""]);
  expectInvalidPaths(new Set(), [""]);
  expectInvalidPaths(/test/, [""]);
  expectInvalidPaths(
    {
      type: "COUNT_TIERS",
      maxPoints: 5,
      tiers: [{ from: 1, points: 5 }],
      countingRule: new Date(),
    },
    ["countingRule"],
  );
});

test("từ chối trường lạ ở cấp gốc của tất cả 11 kiểu quy tắc", () => {
  for (const sample of createValidSamples()) {
    expectInvalidPaths({ ...sample, unknownField: true }, ["unknownField"]);
  }
});

test("từ chối trường lạ trong tiers, countingRule và hình thức con của K4", () => {
  expectInvalidPaths(
    { type: "COUNT_TIERS", maxPoints: 5, tiers: [{ tu: 1, den: 5, points: 2 }] },
    ["tiers[0].tu", "tiers[0].den", "tiers[0]"],
  );
  expectInvalidPaths(
    {
      type: "COUNT_TIERS",
      maxPoints: 5,
      tiers: [{ from: 1, to: 5, bao_gom_tu: false, points: 2 }],
    },
    ["tiers[0].bao_gom_tu"],
  );
  expectInvalidPaths(
    {
      type: "COUNT_TIERS",
      maxPoints: 5,
      tiers: [{ from: 1, points: 5 }],
      countingRule: { toi_da_moi_tuan: 1 },
    },
    ["countingRule.toi_da_moi_tuan"],
  );
  expectInvalidPaths(
    {
      type: "PARTICIPATION_MODE",
      maxPoints: 10,
      modes: {
        self_organized: { type: "PASS_FAIL", points: 10, evidence: [], extraFlag: true },
        participation: {
          type: "RATIO_TIERS",
          numerator: "participant_count",
          denominator: "assigned_count",
          evidence: [],
          tiers: [{ from: 50, points: 5 }],
          extraFlag: 1,
        },
      },
    },
    ["modes.self_organized.extraFlag", "modes.participation.extraFlag"],
  );
});

test("từ chối trường lạ trong đối tượng con của K5, K8 và K9", () => {
  expectInvalidPaths(
    {
      type: "UNIT_SIZE_TIERS",
      maxPoints: 5,
      grouping: { attribute: "member_count", cutoffDate: "period_open_date", extraGroup: 1 },
      numerator: "participant_count",
      denominator: "member_count",
      groups: [
        {
          condition: { operator: ">=", threshold: 1000, extraCond: 1 },
          tiers: [{ from: 10, points: 5 }],
          extraItem: 1,
        },
      ],
    },
    ["grouping.extraGroup", "groups[0].extraItem", "groups[0].condition.extraCond"],
  );
  expectInvalidPaths(
    {
      type: "AWARD_RANK",
      pointsByRank: { first: 10, second: 7, third: 5, consolation: 3, special: 12 },
      aggregation: "max",
      maxPoints: 10,
    },
    ["pointsByRank.special"],
  );
  expectInvalidPaths(
    {
      type: "QUALITATIVE_LEVEL",
      maxPoints: 3,
      levels: [{ code: "level_1", description: "Mức 1", points: 3, extraLevel: true }],
    },
    ["levels[0].extraLevel"],
  );
});

test("từ chối maxPoints thiếu, âm hoặc NaN ở mọi kiểu có maxPoints (K2–K9, MANUAL_ENTRY)", () => {
  const samplesWithMax = createValidSamples().filter((sample) => "maxPoints" in sample);
  expect(samplesWithMax).toHaveLength(9);
  for (const sample of samplesWithMax) {
    const withoutMax = { ...sample } as Record<string, unknown>;
    delete withoutMax.maxPoints;
    expectInvalidPaths(withoutMax, ["maxPoints"]);
    expectInvalidPaths({ ...sample, maxPoints: -1 }, ["maxPoints"]);
    expectInvalidPaths({ ...sample, maxPoints: Number.NaN }, ["maxPoints"]);
  }
});

test("từ chối note không phải chuỗi ở tất cả 11 kiểu quy tắc", () => {
  const samples = createValidSamples();
  expect(samples).toHaveLength(11);
  for (const sample of samples) {
    expectInvalidPaths({ ...sample, note: 123 }, ["note"]);
  }
});

test("K4 kiểm tra đầy đủ nhánh lỗi trong quy tắc con RATIO_TIERS và trần con nhỏ hơn trần cha", () => {
  expectInvalidPaths(
    {
      type: "PARTICIPATION_MODE",
      maxPoints: 12,
      modes: {
        participation: {
          type: "RATIO_TIERS",
          numerator: "",
          denominator: "  ",
          roundAggregation: "invalid",
          maxPoints: -1,
          note: 99,
          evidence: "approved_plan",
          tiers: [{ from: 50, points: 5 }],
        },
      },
    },
    [
      "modes.participation.numerator",
      "modes.participation.denominator",
      "modes.participation.roundAggregation",
      "modes.participation.maxPoints",
      "modes.participation.note",
      "modes.participation.evidence",
    ],
  );
  const subCapResult = validateScoringParams({
    type: "PARTICIPATION_MODE",
    maxPoints: 12,
    modes: {
      participation: {
        type: "RATIO_TIERS",
        numerator: "participant_count",
        denominator: "assigned_count",
        maxPoints: 8,
        evidence: [],
        tiers: [{ from: 80, points: 9 }],
      },
    },
  });
  expect(subCapResult.valid).toBe(false);
  if (!subCapResult.valid) {
    expect(subCapResult.errors.map((error) => error.path)).toEqual([
      "modes.participation.tiers[0].points",
    ]);
  }
});

test("K4 áp trần con khi trần cha không hợp lệ và chỉ báo lỗi ở type khi type con lạ", () => {
  expectInvalidPaths(
    {
      type: "PARTICIPATION_MODE",
      maxPoints: -1,
      modes: {
        participation: {
          type: "RATIO_TIERS",
          numerator: "participant_count",
          denominator: "assigned_count",
          maxPoints: 8,
          evidence: [],
          tiers: [{ from: 80, points: 9 }],
        },
      },
    },
    ["maxPoints", "modes.participation.tiers[0].points"],
  );
  const unknownSubType = validateScoringParams({
    type: "PARTICIPATION_MODE",
    maxPoints: 10,
    modes: {
      other: {
        type: "COUNT_TIERS",
        maxPoints: 5,
        tiers: [{ from: 1, points: 5 }],
      },
    },
  });
  expect(unknownSubType.valid).toBe(false);
  if (!unknownSubType.valid) {
    expect(unknownSubType.errors.map((error) => error.path)).toEqual(["modes.other.type"]);
    expect(unknownSubType.errors[0].message).toContain("PASS_FAIL");
  }
  const nestedK4 = validateScoringParams({
    type: "PARTICIPATION_MODE",
    maxPoints: 10,
    modes: { nested: { type: "PARTICIPATION_MODE", maxPoints: 10, modes: {} } },
  });
  expect(nestedK4.valid).toBe(false);
  if (!nestedK4.valid) {
    expect(nestedK4.errors.map((error) => error.path)).toEqual(["modes.nested.type"]);
    expect(nestedK4.errors[0].message).toContain("PARTICIPATION_MODE");
  }
});

test("từ chối cấu trúc sai kiểu ở tiers[i], evidence, modes và khóa rỗng của K4", () => {
  expectInvalidPaths({ type: "COUNT_TIERS", maxPoints: 5, tiers: [null, "invalid"] }, [
    "tiers[0]",
    "tiers[1]",
  ]);
  expectInvalidPaths({ type: "PARTICIPATION_MODE", maxPoints: 10, modes: [] }, ["modes"]);
  expectInvalidPaths(
    {
      type: "PARTICIPATION_MODE",
      maxPoints: 10,
      modes: {
        "  ": { type: "PASS_FAIL", points: 5, evidence: "approved_plan", note: 1 },
        broken: null,
      },
    },
    ["modes", "modes.  .evidence", "modes.  .note", "modes.broken"],
  );
});

test("từ chối cấu trúc sai kiểu ở K5, K6, K7, K8 và K9", () => {
  expectInvalidPaths(
    {
      type: "UNIT_SIZE_TIERS",
      maxPoints: 5,
      grouping: null,
      numerator: "participant_count",
      denominator: "member_count",
      groups: [null, { condition: "invalid", tiers: "invalid" }],
    },
    ["grouping", "groups[0]", "groups[1].condition", "groups[1].tiers"],
  );
  expectInvalidPaths({ type: "POINTS_BY_OCCURRENCE", pointsByOccurrence: "invalid", maxPoints: 5 }, [
    "pointsByOccurrence",
  ]);
  expectInvalidPaths({ type: "CAPPED_PER_ITEM", pointsByCategory: [], maxPoints: 10 }, [
    "pointsByCategory",
  ]);
  expectInvalidPaths({ type: "AWARD_RANK", pointsByRank: [], aggregation: "max", maxPoints: 10 }, [
    "pointsByRank",
  ]);
  expectInvalidPaths({ type: "QUALITATIVE_LEVEL", maxPoints: 3, levels: [null, 123] }, [
    "levels[0]",
    "levels[1]",
  ]);
});
