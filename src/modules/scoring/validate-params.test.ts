import { expect, test } from "vitest";
import { validateScoringParams } from "./index";
import type { K4Params, K5Params } from "./index";

function expectInvalidPaths(input: unknown, expectedPaths: string[]): void {
  const result = validateScoringParams(input);
  expect(result.valid).toBe(false);
  if (result.valid) return;
  const actualPaths = result.errors.map((error) => error.path);
  for (const path of expectedPaths) {
    expect(actualPaths).toContain(path);
  }
}

test("từ chối đầu vào không phải đối tượng hoặc sai type", () => {
  expectInvalidPaths(null, [""]);
  expectInvalidPaths([], [""]);
  expectInvalidPaths("PASS_FAIL", [""]);
  expectInvalidPaths({}, ["type"]);
  expectInvalidPaths({ type: "UNKNOWN_TYPE" }, ["type"]);
  const nullProto = Object.assign(Object.create(null), { type: "PASS_FAIL", points: 5 });
  expect(validateScoringParams(nullProto).valid).toBe(true);
});

test("K1 PASS_FAIL hợp lệ và các ca lỗi tiêu biểu", () => {
  const ok = validateScoringParams({ type: "PASS_FAIL", points: 5 });
  expect(ok.valid).toBe(true);
  if (ok.valid && ok.data.type === "PASS_FAIL") {
    expect(ok.data.points).toBe(5);
  }
  expect(validateScoringParams({ type: "PASS_FAIL", points: 0 }).valid).toBe(true);
  expectInvalidPaths({ type: "PASS_FAIL" }, ["points"]);
  expectInvalidPaths({ type: "PASS_FAIL", points: "5" }, ["points"]);
  expectInvalidPaths({ type: "PASS_FAIL", points: Number.NaN }, ["points"]);
  expectInvalidPaths({ type: "PASS_FAIL", points: Number.POSITIVE_INFINITY }, ["points"]);
  expectInvalidPaths({ type: "PASS_FAIL", points: -1 }, ["points"]);
  expectInvalidPaths({ type: "PASS_FAIL", points: 5, note: 123 }, ["note"]);
});

test("K2 COUNT_TIERS biểu diễn được 1.1, 14.6 (C1), thưởng SV5T 4 bậc và includeTo: true", () => {
  const rule1_1 = {
    type: "COUNT_TIERS",
    maxPoints: 5,
    countingRule: { maxPerWeek: 1 },
    tiers: [
      { from: 5, points: 5 },
      { from: 2, to: 5, points: 2 },
      { from: 0, to: 2, points: 0 },
    ],
  };
  const rule14_6 = {
    type: "COUNT_TIERS",
    maxPoints: 15,
    tiers: [
      { from: 6, points: 15 },
      { equals: 5, points: 10 },
      { from: 0, to: 5, points: 0 },
    ],
  };
  const sv5tBonus = {
    type: "COUNT_TIERS",
    maxPoints: 15,
    tiers: [
      { from: 10, points: 15 },
      { from: 5, to: 10, points: 10 },
      { from: 1, to: 5, points: 7 },
      { equals: 0, points: 0 },
    ],
  };
  const inclusiveUpperBound = {
    type: "COUNT_TIERS",
    maxPoints: 7,
    tiers: [
      { from: 1, to: 4, includeTo: true, points: 7 },
      { equals: 0, points: 0 },
    ],
  };
  expect(validateScoringParams(rule1_1).valid).toBe(true);
  expect(validateScoringParams(rule14_6).valid).toBe(true);
  expect(validateScoringParams(sv5tBonus).valid).toBe(true);
  expect(validateScoringParams(inclusiveUpperBound).valid).toBe(true);
});

test("K2 từ chối bảng bậc rỗng, điểm vượt trần và maxPerWeek không nguyên dương", () => {
  expectInvalidPaths({ type: "COUNT_TIERS", maxPoints: 5, tiers: [] }, ["tiers"]);
  expectInvalidPaths(
    { type: "COUNT_TIERS", maxPoints: 5, tiers: [{ from: 1, points: 6 }] },
    ["tiers[0].points"],
  );
  expectInvalidPaths(
    { type: "COUNT_TIERS", maxPoints: 5, tiers: [{ from: 1, points: 2 }], countingRule: "invalid" },
    ["countingRule"],
  );
  for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, "1"]) {
    expectInvalidPaths(
      {
        type: "COUNT_TIERS",
        maxPoints: 5,
        tiers: [{ from: 1, points: 2 }],
        countingRule: { maxPerWeek: bad },
      },
      ["countingRule.maxPerWeek"],
    );
  }
});

test("ScoreTier từ chối bậc rỗng, from >= to, xung đột equals và cờ biên không có biên", () => {
  const wrap = (tiers: unknown[]) => ({ type: "COUNT_TIERS", maxPoints: 10, tiers });
  expectInvalidPaths(wrap([{ points: 5 }]), ["tiers[0]"]);
  expectInvalidPaths(wrap([{ from: 10, to: 10, points: 5 }]), ["tiers[0].from"]);
  expectInvalidPaths(wrap([{ from: 12, to: 10, points: 5 }]), ["tiers[0].from"]);
  expectInvalidPaths(wrap([{ equals: 5, from: 5, points: 5 }]), ["tiers[0].from"]);
  expectInvalidPaths(wrap([{ equals: 5, to: 6, points: 5 }]), ["tiers[0].to"]);
  expectInvalidPaths(wrap([{ equals: 5, includeFrom: true, points: 5 }]), ["tiers[0].includeFrom"]);
  expectInvalidPaths(wrap([{ equals: 5, includeTo: false, points: 5 }]), ["tiers[0].includeTo"]);
  expectInvalidPaths(wrap([{ to: 5, includeFrom: true, points: 5 }]), ["tiers[0].includeFrom"]);
  expectInvalidPaths(wrap([{ from: 5, includeTo: true, points: 5 }]), ["tiers[0].includeTo"]);
  expectInvalidPaths(wrap([{ from: -1, points: 5 }]), ["tiers[0].from"]);
  expectInvalidPaths(wrap([{ from: Number.NaN, points: 5 }]), ["tiers[0].from"]);
  expectInvalidPaths(wrap([{ to: -1, points: 5 }]), ["tiers[0].to"]);
  expectInvalidPaths(wrap([{ to: Number.NaN, points: 5 }]), ["tiers[0].to"]);
  expectInvalidPaths(wrap([{ from: 1, points: -1 }]), ["tiers[0].points"]);
});

test("ScoreTier từ chối equals không hợp lệ và includeFrom/includeTo sai kiểu", () => {
  const wrap = (tiers: unknown[]) => ({ type: "COUNT_TIERS", maxPoints: 10, tiers });
  for (const badEquals of ["100", -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    expectInvalidPaths(wrap([{ equals: badEquals, points: 5 }]), ["tiers[0].equals"]);
  }
  expectInvalidPaths(wrap([{ from: 1, includeFrom: "true", points: 5 }]), ["tiers[0].includeFrom"]);
  expectInvalidPaths(wrap([{ to: 5, includeTo: 1, points: 5 }]), ["tiers[0].includeTo"]);
  expectInvalidPaths(wrap([{ from: 1, to: 5, includeFrom: 0, includeTo: "false", points: 5 }]), [
    "tiers[0].includeFrom",
    "tiers[0].includeTo",
  ]);
});

test("K3 RATIO_TIERS hỗ trợ nhiều đợt average và biên tỷ lệ vượt 100%", () => {
  const ok = validateScoringParams({
    type: "RATIO_TIERS",
    numerator: "participant_count",
    denominator: "member_count",
    roundAggregation: "average",
    maxPoints: 10,
    tiers: [
      { from: 120, points: 10 },
      { from: 100, to: 120, points: 8 },
      { from: 80, to: 100, points: 5 },
    ],
  });
  expect(ok.valid).toBe(true);
});

test("K3 từ chối chuỗi rỗng, roundAggregation khác average và điểm vượt trần", () => {
  for (const badAggregation of ["sum", "min", "max", "invalid", 123]) {
    expectInvalidPaths(
      {
        type: "RATIO_TIERS",
        numerator: "participant_count",
        denominator: "member_count",
        roundAggregation: badAggregation,
        maxPoints: 5,
        tiers: [{ from: 50, points: 5 }],
      },
      ["roundAggregation"],
    );
  }
  expectInvalidPaths(
    {
      type: "RATIO_TIERS",
      numerator: "   ",
      denominator: "",
      roundAggregation: "invalid",
      maxPoints: 5,
      tiers: [{ from: 50, points: 6 }],
    },
    ["numerator", "denominator", "roundAggregation", "tiers[0].points"],
  );
});

test("K4 PARTICIPATION_MODE chấp nhận evidence rỗng và trần con <= trần cha", () => {
  const ok = validateScoringParams({
    type: "PARTICIPATION_MODE",
    maxPoints: 12,
    modes: {
      self_organized: { type: "PASS_FAIL", points: 12, evidence: ["approved_plan"] },
      participation: {
        type: "RATIO_TIERS",
        numerator: "participant_count",
        denominator: "assigned_count",
        maxPoints: 10,
        evidence: [],
        tiers: [{ from: 80, points: 10 }],
      },
    },
  });
  expect(ok.valid).toBe(true);
});

test("K4 từ chối lồng K4 trong K4, modes rỗng, evidence chứa chuỗi rỗng và vượt trần", () => {
  expectInvalidPaths({ type: "PARTICIPATION_MODE", maxPoints: 10, modes: {} }, ["modes"]);
  expectInvalidPaths(
    {
      type: "PARTICIPATION_MODE",
      maxPoints: 10,
      modes: {
        nested: {
          type: "PARTICIPATION_MODE",
          maxPoints: 10,
          modes: {},
        },
      },
    },
    ["modes.nested.type"],
  );
  expectInvalidPaths(
    {
      type: "PARTICIPATION_MODE",
      maxPoints: 10,
      modes: {
        self_organized: { type: "PASS_FAIL", points: 12, evidence: ["  "] },
        participation: {
          type: "RATIO_TIERS",
          numerator: "participant_count",
          denominator: "assigned_count",
          maxPoints: 11,
          evidence: [],
          tiers: [{ from: 50, points: 11 }],
        },
      },
    },
    [
      "modes.self_organized.points",
      "modes.self_organized.evidence[0]",
      "modes.participation.maxPoints",
      "modes.participation.tiers[0].points",
    ],
  );
});

test("K5 UNIT_SIZE_TIERS kiểm tra phân nhóm, numerator/denominator bắt buộc, ngưỡng > 0 và bảng bậc", () => {
  expectInvalidPaths(
    {
      type: "UNIT_SIZE_TIERS",
      maxPoints: 5,
      grouping: { attribute: "", cutoffDate: "  " },
      numerator: " ",
      denominator: "",
      groups: [],
    },
    ["grouping.attribute", "grouping.cutoffDate", "numerator", "denominator", "groups"],
  );
  expectInvalidPaths(
    {
      type: "UNIT_SIZE_TIERS",
      maxPoints: 5,
      grouping: { attribute: "member_count", cutoffDate: "period_open_date" },
      groups: [
        {
          condition: { operator: "==", threshold: 0 },
          tiers: [{ from: 10, points: 6 }],
        },
      ],
    },
    [
      "numerator",
      "denominator",
      "groups[0].condition.operator",
      "groups[0].condition.threshold",
      "groups[0].tiers[0].points",
    ],
  );
});

test("K6 POINTS_BY_OCCURRENCE hợp lệ cho 6.1 và từ chối mảng rỗng hoặc số âm", () => {
  expect(
    validateScoringParams({
      type: "POINTS_BY_OCCURRENCE",
      pointsByOccurrence: [1, 1, 2, 2],
      maxPoints: 6,
    }).valid,
  ).toBe(true);
  expectInvalidPaths({ type: "POINTS_BY_OCCURRENCE", pointsByOccurrence: [], maxPoints: 6 }, [
    "pointsByOccurrence",
  ]);
  expectInvalidPaths(
    { type: "POINTS_BY_OCCURRENCE", pointsByOccurrence: [1, -2, Number.NaN], maxPoints: -1 },
    ["maxPoints", "pointsByOccurrence[1]", "pointsByOccurrence[2]"],
  );
});

test("K7 CAPPED_PER_ITEM hợp lệ với đúng 1 chế độ đơn giá và từ chối thiếu/trùng", () => {
  expect(
    validateScoringParams({ type: "CAPPED_PER_ITEM", pointsPerItem: 5, maxPoints: 10 }).valid,
  ).toBe(true);
  expect(
    validateScoringParams({
      type: "CAPPED_PER_ITEM",
      pointsByCategory: { individual: 2, team: 4 },
      maxPoints: 8,
    }).valid,
  ).toBe(true);
  expectInvalidPaths({ type: "CAPPED_PER_ITEM", maxPoints: 10 }, ["pointsPerItem"]);
  expectInvalidPaths(
    {
      type: "CAPPED_PER_ITEM",
      pointsPerItem: 2,
      pointsByCategory: { individual: 2 },
      maxPoints: 10,
    },
    ["pointsByCategory"],
  );
  expectInvalidPaths({ type: "CAPPED_PER_ITEM", pointsPerItem: 0, maxPoints: 10 }, [
    "pointsPerItem",
  ]);
  expectInvalidPaths({ type: "CAPPED_PER_ITEM", pointsByCategory: {}, maxPoints: 10 }, [
    "pointsByCategory",
  ]);
  expectInvalidPaths({ type: "CAPPED_PER_ITEM", pointsByCategory: { " ": 0 }, maxPoints: 10 }, [
    "pointsByCategory",
    "pointsByCategory. ",
  ]);
});

test("K8 AWARD_RANK hợp lệ cho max/sum và kiểm tra thiếu hạng, vượt trần ở chế độ max", () => {
  expect(
    validateScoringParams({
      type: "AWARD_RANK",
      pointsByRank: { first: 10, second: 7, third: 5, consolation: 3 },
      aggregation: "max",
      maxPoints: 10,
    }).valid,
  ).toBe(true);
  expect(
    validateScoringParams({
      type: "AWARD_RANK",
      pointsByRank: { first: 5, second: 4, third: 3, consolation: 2 },
      aggregation: "sum",
      maxPoints: 15,
    }).valid,
  ).toBe(true);
  expectInvalidPaths(
    {
      type: "AWARD_RANK",
      pointsByRank: { first: 12, second: 7, third: -1, consolation: 3 },
      aggregation: "max",
      maxPoints: 10,
    },
    ["pointsByRank.first", "pointsByRank.third"],
  );
  expectInvalidPaths(
    {
      type: "AWARD_RANK",
      pointsByRank: { first: 5, second: 4, third: 3 },
      aggregation: "max",
      maxPoints: 10,
    },
    ["pointsByRank.consolation"],
  );
  expectInvalidPaths(
    {
      type: "AWARD_RANK",
      pointsByRank: { first: 5, second: 4, third: 3, consolation: 2 },
      aggregation: "avg",
      maxPoints: 10,
    },
    ["aggregation"],
  );
});

test("K9 QUALITATIVE_LEVEL hợp lệ cho 9.1 (C4) và từ chối trùng mã, rỗng, vượt trần", () => {
  expect(
    validateScoringParams({
      type: "QUALITATIVE_LEVEL",
      maxPoints: 3,
      levels: [
        {
          code: "verified_result",
          description: "Có hoạt động thực tế và kết quả kiểm chứng",
          points: 3,
        },
        {
          code: "paper_only",
          description: "Chỉ có kế hoạch, thư ngỏ hoặc bài chia sẻ",
          points: 2,
        },
      ],
    }).valid,
  ).toBe(true);
  expectInvalidPaths({ type: "QUALITATIVE_LEVEL", maxPoints: 3, levels: [] }, ["levels"]);
  expectInvalidPaths(
    {
      type: "QUALITATIVE_LEVEL",
      maxPoints: 3,
      levels: [
        { code: "level_1", description: "Mức 1", points: 4 },
        { code: " level_1 ", description: "  ", points: -1 },
        { code: "   ", description: "Mức 3", points: 1 },
      ],
    },
    ["levels[0].points", "levels[1].code", "levels[1].description", "levels[1].points", "levels[2].code"],
  );
});

test("K10 VIOLATION_DEDUCTION hợp lệ theo Q6 và từ chối điểm trừ <= 0", () => {
  expect(
    validateScoringParams({
      type: "VIOLATION_DEDUCTION",
      pointsPerViolation: 2,
      note: "Trừ 2 điểm/lần khi không triệu tập theo yêu cầu",
    }).valid,
  ).toBe(true);
  expectInvalidPaths({ type: "VIOLATION_DEDUCTION", pointsPerViolation: 0 }, [
    "pointsPerViolation",
  ]);
  expectInvalidPaths({ type: "VIOLATION_DEDUCTION", pointsPerViolation: -2 }, [
    "pointsPerViolation",
  ]);
  expectInvalidPaths(
    { type: "VIOLATION_DEDUCTION", pointsPerViolation: Number.POSITIVE_INFINITY },
    ["pointsPerViolation"],
  );
});

test("MANUAL_ENTRY hợp lệ và từ chối maxPoints âm hoặc sai kiểu", () => {
  expect(validateScoringParams({ type: "MANUAL_ENTRY", maxPoints: 10 }).valid).toBe(true);
  expect(
    validateScoringParams({ type: "MANUAL_ENTRY", maxPoints: 0, note: "Tùy chỉnh" }).valid,
  ).toBe(true);
  expectInvalidPaths({ type: "MANUAL_ENTRY", maxPoints: -1 }, ["maxPoints"]);
  expectInvalidPaths({ type: "MANUAL_ENTRY", maxPoints: Number.NaN, note: 1 }, [
    "maxPoints",
    "note",
  ]);
});

test("mẫu chuẩn điều kiện 18.1 (L4) theo tài liệu phân tích yêu cầu đạt kiểm tra", () => {
  const sample18_1: K5Params = {
    type: "UNIT_SIZE_TIERS",
    maxPoints: 5,
    grouping: { attribute: "member_count", cutoffDate: "period_open_date" },
    numerator: "participant_count",
    denominator: "member_count",
    groups: [
      {
        condition: { operator: ">=", threshold: 1000 },
        tiers: [
          { from: 10, points: 5 },
          { from: 5, to: 10, points: 3 },
          { from: 1, to: 5, points: 2 },
          { from: 0, to: 1, points: 0 },
        ],
      },
      {
        condition: { operator: "<", threshold: 1000 },
        tiers: [
          { from: 20, points: 5 },
          { from: 10, to: 20, points: 3 },
          { from: 5, to: 10, points: 2 },
          { from: 0, to: 5, points: 0 },
        ],
      },
    ],
    note: "from bao gồm, to không bao gồm (mục 8)",
  };
  expect(validateScoringParams(sample18_1).valid).toBe(true);
});

test("mẫu chuẩn điều kiện 6.3 (L3) dùng includeFrom: false đạt kiểm tra", () => {
  const sample6_3: K4Params = {
    type: "PARTICIPATION_MODE",
    maxPoints: 12,
    modes: {
      self_organized: {
        type: "PASS_FAIL",
        points: 12,
        evidence: ["approved_plan", "summary_report", "fanpage_link"],
      },
      participation: {
        type: "RATIO_TIERS",
        numerator: "participant_count",
        denominator: "assigned_count",
        evidence: [],
        tiers: [
          { from: 100, includeFrom: false, points: 10 },
          { equals: 100, points: 12 },
          { from: 70, to: 100, points: 5 },
          { from: 50, to: 70, points: 3 },
        ],
      },
    },
  };
  expect(validateScoringParams(sample6_3).valid).toBe(true);
});
