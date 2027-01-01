import { expect, test } from "vitest";

import {
  scoreParticipationMode,
  scorePointsByOccurrence,
  scoreRatioTiers,
  scoreUnitSizeTiers,
  type K1Params,
  type K3Params,
  type K4Params,
  type K5Params,
  type K6Params,
  type PointsByOccurrenceInput,
  type RatioRoundInput,
  type RatioTiersInput,
  type UnitSizeTiersInput,
} from "./index";

// =============================================================================
// K3 — RATIO_TIERS: phủ đủ 7 điều kiện trong bộ tiêu chí chuẩn
// =============================================================================

interface K3SnapshotCase {
  code: string;
  params: K3Params;
  samples: ReadonlyArray<readonly [numerator: number, denominator: number, expected: number]>;
}

const TC1_ND2_1_PARAMS: K3Params = {
  type: "RATIO_TIERS",
  maxPoints: 3,
  numerator: "completed_count",
  denominator: "member_count",
  roundAggregation: "average",
  tiers: [
    { from: 100, points: 3 },
    { from: 70, to: 100, points: 2 },
    { from: 50, to: 70, points: 1 },
    { from: 0, to: 50, points: 0 },
  ],
};

const TC1_ND2_2_PARAMS: K3Params = {
  type: "RATIO_TIERS",
  maxPoints: 3,
  numerator: "shared_post_count",
  denominator: "assigned_post_count",
  tiers: [
    { from: 100, points: 3 },
    { from: 70, to: 100, points: 2 },
    { from: 0, to: 70, points: 0 },
  ],
};

const K3_SNAPSHOT_CASES: readonly K3SnapshotCase[] = [
  {
    code: "TC1.ND2.1",
    params: TC1_ND2_1_PARAMS,
    samples: [
      [0, 100, 0],
      [499, 1000, 0],
      [50, 100, 1],
      [699, 1000, 1],
      [70, 100, 2],
      [999, 1000, 2],
      [100, 100, 3],
      [120, 100, 3],
    ],
  },
  {
    code: "TC1.ND2.2",
    params: TC1_ND2_2_PARAMS,
    samples: [
      [0, 10, 0],
      [699, 1000, 0],
      [7, 10, 2],
      [999, 1000, 2],
      [10, 10, 3],
      [15, 10, 3],
    ],
  },
  {
    code: "TC2.ND8.2",
    params: {
      type: "RATIO_TIERS",
      maxPoints: 3,
      numerator: "participant_count",
      denominator: "assigned_count",
      tiers: [
        { from: 100, points: 3 },
        { from: 0, to: 100, points: 0 },
      ],
    },
    samples: [
      [0, 20, 0],
      [999, 1000, 0],
      [20, 20, 3],
      [25, 20, 3],
    ],
  },
  {
    code: "TC5.ND14.3",
    params: {
      type: "RATIO_TIERS",
      maxPoints: 3,
      numerator: "registered_count",
      denominator: "member_count",
      tiers: [
        { from: 100, points: 3 },
        { from: 70, to: 100, points: 1 },
        { from: 0, to: 70, points: 0 },
      ],
    },
    samples: [
      [0, 100, 0],
      [699, 1000, 0],
      [70, 100, 1],
      [999, 1000, 1],
      [100, 100, 3],
      [115, 100, 3],
    ],
  },
  {
    code: "TC5.ND14.4",
    params: {
      type: "RATIO_TIERS",
      maxPoints: 3,
      numerator: "evaluated_count",
      denominator: "member_count",
      tiers: [
        { from: 100, points: 3 },
        { from: 70, to: 100, points: 1 },
        { from: 0, to: 70, points: 0 },
      ],
    },
    samples: [
      [0, 100, 0],
      [699, 1000, 0],
      [70, 100, 1],
      [999, 1000, 1],
      [100, 100, 3],
      [110, 100, 3],
    ],
  },
  {
    code: "TC5.ND14.5",
    params: {
      type: "RATIO_TIERS",
      maxPoints: 3,
      numerator: "excellent_count",
      denominator: "member_count",
      tiers: [
        { from: 50, points: 3 },
        { from: 0, to: 50, points: 0 },
      ],
    },
    samples: [
      [0, 100, 0],
      [499, 1000, 0],
      [50, 100, 3],
      [100, 100, 3],
      [120, 100, 3],
    ],
  },
  {
    code: "DT3",
    params: {
      type: "RATIO_TIERS",
      maxPoints: 10,
      numerator: "participant_count",
      denominator: "assigned_count",
      tiers: [
        { from: 100, points: 10 },
        { from: 70, to: 100, points: 7 },
        { from: 50, to: 70, points: 5 },
        { from: 30, to: 50, points: 3 },
        { from: 0, to: 30, points: 0 },
      ],
    },
    samples: [
      [0, 100, 0],
      [299, 1000, 0],
      [30, 100, 3],
      [499, 1000, 3],
      [50, 100, 5],
      [699, 1000, 5],
      [70, 100, 7],
      [999, 1000, 7],
      [100, 100, 10],
      [130, 100, 10],
    ],
  },
];

test.each(K3_SNAPSHOT_CASES)(
  "K3 $code: tính đúng mọi mốc biên dưới/trên và không vượt trần khi vượt 100%",
  ({ params, samples }) => {
    for (const [numerator, denominator, expected] of samples) {
      expect(scoreRatioTiers(params, { numerator, denominator })).toEqual({
        ok: true,
        points: expected,
      });
    }
  },
);

test.each([
  [
    "trung bình cộng tỷ lệ khác gộp tổng tử/tổng mẫu (10% và 90% -> 50% -> 1đ)",
    [
      { numerator: 1, denominator: 10 },
      { numerator: 90, denominator: 100 },
    ],
    1,
  ],
  [
    "tránh sai số dấu phẩy động ở biên 50% với 3 đợt 3/6, 5/6, 1/6 -> đúng 50% -> 1đ",
    [
      { numerator: 3, denominator: 6 },
      { numerator: 5, denominator: 6 },
      { numerator: 1, denominator: 6 },
    ],
    1,
  ],
  [
    "sát dưới mốc 100% không bao giờ làm tròn vọt chạm biên trên -> 2đ",
    [
      { numerator: 999_999, denominator: 1_000_000 },
      { numerator: 1_000_000, denominator: 1_000_000 },
    ],
    2,
  ],
  [
    "trung bình nhiều đợt đúng biên 70% -> 2đ",
    [
      { numerator: 4, denominator: 10 },
      { numerator: 7, denominator: 10 },
      { numerator: 10, denominator: 10 },
    ],
    2,
  ],
  [
    "trung bình nhiều đợt đúng biên 100% -> 3đ",
    [
      { numerator: 8, denominator: 10 },
      { numerator: 12, denominator: 10 },
    ],
    3,
  ],
  [
    "số thập phân trong rounds vẫn tính đúng trung bình cộng (35% và 65% -> 50% -> 1đ)",
    [
      { numerator: 3.5, denominator: 10 },
      { numerator: 6.5, denominator: 10 },
    ],
    1,
  ],
  [
    "số thập phân có tử số 0 ở mọi đợt trả 0 điểm",
    [
      { numerator: 0, denominator: 1.5 },
      { numerator: 0, denominator: 2.5 },
    ],
    0,
  ],
  ["1 đợt truyền qua mảng rounds (7/10 -> 70% -> 2đ)", [{ numerator: 7, denominator: 10 }], 2],
] as ReadonlyArray<readonly [string, readonly RatioRoundInput[], number]>)(
  "K3 TC1.ND2.1 nhiều đợt (roundAggregation=average): %s",
  (_label, rounds, expectedPoints) => {
    expect(scoreRatioTiers(TC1_ND2_1_PARAMS, { rounds })).toEqual({
      ok: true,
      points: expectedPoints,
    });
  },
);

test("K3 TC1.ND2.1 chấp nhận 1 đợt trực tiếp và từ chối rounds rỗng hoặc khi không có roundAggregation", () => {
  expect(scoreRatioTiers(TC1_ND2_1_PARAMS, { numerator: 7, denominator: 10 })).toEqual({
    ok: true,
    points: 2,
  });
  expect(scoreRatioTiers(TC1_ND2_1_PARAMS, { rounds: [] }).ok).toBe(false);
  expect(
    scoreRatioTiers(TC1_ND2_2_PARAMS, { rounds: [{ numerator: 10, denominator: 10 }] }),
  ).toEqual({
    ok: false,
    error:
      "Quy tắc không cấu hình gộp nhiều đợt (roundAggregation) nên cần truyền trực tiếp numerator và denominator.",
  });
});

// =============================================================================
// K5 — UNIT_SIZE_TIERS: TC7.ND18.1 và toàn bộ toán tử điều kiện quy mô
// =============================================================================

const TC7_ND18_1_PARAMS: K5Params = {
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
};

test.each([
  [1000, 0, 1000, 0],
  [1000, 9, 1000, 0],
  [1000, 10, 1000, 2],
  [1000, 49, 1000, 2],
  [1000, 50, 1000, 3],
  [1000, 99, 1000, 3],
  [1000, 100, 1000, 5],
  [1000, 500, 1000, 5],
  [999, 0, 1000, 0],
  [999, 49, 1000, 0],
  [999, 50, 1000, 2],
  [999, 99, 1000, 2],
  [999, 100, 1000, 3],
  [999, 199, 1000, 3],
  [999, 200, 1000, 5],
  [999, 500, 1000, 5],
] as const)(
  "K5 TC7.ND18.1: unitSize=%i, tỷ lệ %i/%i -> %i điểm",
  (unitSize, numerator, denominator, expected) => {
    expect(scoreUnitSizeTiers(TC7_ND18_1_PARAMS, { unitSize, numerator, denominator })).toEqual({
      ok: true,
      points: expected,
    });
  },
);

test("K5 hỗ trợ toán tử > và <=, đồng thời báo lỗi khi không khớp hoặc khớp nhiều hơn 1 nhóm", () => {
  const gtLteParams: K5Params = {
    type: "UNIT_SIZE_TIERS",
    maxPoints: 5,
    grouping: { attribute: "member_count", cutoffDate: "period_open_date" },
    numerator: "participant_count",
    denominator: "member_count",
    groups: [
      { condition: { operator: "<=", threshold: 500 }, tiers: [{ from: 10, points: 4 }] },
      { condition: { operator: ">", threshold: 500 }, tiers: [{ from: 10, points: 5 }] },
    ],
  };
  expect(
    scoreUnitSizeTiers(gtLteParams, { unitSize: 500, numerator: 10, denominator: 100 }),
  ).toEqual({ ok: true, points: 4 });
  expect(
    scoreUnitSizeTiers(gtLteParams, { unitSize: 501, numerator: 10, denominator: 100 }),
  ).toEqual({ ok: true, points: 5 });

  const gapParams: K5Params = {
    ...gtLteParams,
    groups: [
      { condition: { operator: "<", threshold: 500 }, tiers: [{ from: 10, points: 4 }] },
      { condition: { operator: ">=", threshold: 1000 }, tiers: [{ from: 10, points: 5 }] },
    ],
  };
  expect(
    scoreUnitSizeTiers(gapParams, { unitSize: 700, numerator: 10, denominator: 100 }),
  ).toEqual({
    ok: false,
    error: "Không có nhóm quy mô nào khớp với giá trị quy mô đơn vị.",
  });

  const overlapParams: K5Params = {
    ...gtLteParams,
    groups: [
      { condition: { operator: ">=", threshold: 500 }, tiers: [{ from: 10, points: 4 }] },
      { condition: { operator: "<=", threshold: 1000 }, tiers: [{ from: 10, points: 5 }] },
    ],
  };
  expect(
    scoreUnitSizeTiers(overlapParams, { unitSize: 700, numerator: 10, denominator: 100 }),
  ).toEqual({
    ok: false,
    error: "Có nhiều hơn một nhóm quy mô cùng khớp với giá trị quy mô đơn vị.",
  });
});

// =============================================================================
// K6 — POINTS_BY_OCCURRENCE: TC2.ND6.1 và ca tổng mảng vượt trần
// =============================================================================

const TC2_ND6_1_PARAMS: K6Params = {
  type: "POINTS_BY_OCCURRENCE",
  pointsByOccurrence: [1, 1, 2, 2],
  maxPoints: 6,
};

test.each([
  [0, 0],
  [1, 1],
  [2, 2],
  [3, 4],
  [4, 6],
  [5, 6],
  [10, 6],
] as const)("K6 TC2.ND6.1 ([1, 1, 2, 2], trần 6): %i lần -> %i điểm", (occurrences, expected) => {
  expect(scorePointsByOccurrence(TC2_ND6_1_PARAMS, { occurrences })).toEqual({
    ok: true,
    points: expected,
  });
});

test("K6 cắt điểm ở trần maxPoints khi tổng mảng pointsByOccurrence vượt trần", () => {
  const cappedParams: K6Params = {
    type: "POINTS_BY_OCCURRENCE",
    pointsByOccurrence: [2, 2, 3],
    maxPoints: 5,
  };
  expect(scorePointsByOccurrence(cappedParams, { occurrences: 2 })).toEqual({
    ok: true,
    points: 4,
  });
  expect(scorePointsByOccurrence(cappedParams, { occurrences: 3 })).toEqual({
    ok: true,
    points: 5,
  });
  expect(scorePointsByOccurrence(cappedParams, { occurrences: 6 })).toEqual({
    ok: true,
    points: 5,
  });
});

// =============================================================================
// K4 + K3 — PARTICIPATION_MODE kết hợp RATIO_TIERS: TC2.ND6.3 (Mùa hè xanh)
// =============================================================================

const TC2_ND6_3_PARAMS: K4Params = {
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
      maxPoints: 12,
      evidence: [],
      tiers: [
        { from: 100, includeFrom: false, points: 10 },
        { equals: 100, points: 12 },
        { from: 70, to: 100, points: 5 },
        { from: 50, to: 70, points: 3 },
        { from: 0, to: 50, points: 0 },
      ],
    },
  },
};

test("K4 + K3 TC2.ND6.3: không tham gia và tự tổ chức tính đúng điểm", () => {
  expect(scoreParticipationMode(TC2_ND6_3_PARAMS, { mode: null })).toEqual({
    ok: true,
    points: 0,
  });
  expect(
    scoreParticipationMode(TC2_ND6_3_PARAMS, { mode: "self_organized", passed: false }),
  ).toEqual({ ok: true, points: 0 });
  expect(
    scoreParticipationMode(TC2_ND6_3_PARAMS, { mode: "self_organized", passed: true }),
  ).toEqual({ ok: true, points: 12 });
});

test.each([
  [0, 100, 0],
  [499, 1000, 0],
  [50, 100, 3],
  [699, 1000, 3],
  [70, 100, 5],
  [999, 1000, 5],
  [100, 100, 12],
  [101, 100, 10],
  [120, 100, 10],
] as const)(
  "K4 + K3 TC2.ND6.3 nhánh participation: tỷ lệ %i/%i -> %i điểm",
  (numerator, denominator, expected) => {
    expect(
      scoreParticipationMode(TC2_ND6_3_PARAMS, {
        mode: "participation",
        numerator,
        denominator,
      }),
    ).toEqual({ ok: true, points: expected });
  },
);

const CUSTOM_K4_RATIO_PARAMS: K4Params = {
  type: "PARTICIPATION_MODE",
  maxPoints: 12,
  modes: {
    capped_ratio: {
      type: "RATIO_TIERS",
      numerator: "participant_count",
      denominator: "assigned_count",
      maxPoints: 6,
      evidence: [],
      tiers: [
        { from: 100, points: 6 },
        { from: 0, to: 100, points: 0 },
      ],
    },
    averaged_ratio: {
      type: "RATIO_TIERS",
      numerator: "completed_count",
      denominator: "member_count",
      roundAggregation: "average",
      evidence: [],
      tiers: [
        { from: 100, includeFrom: false, points: 10 },
        { equals: 100, points: 12 },
        { from: 50, to: 100, points: 4 },
      ],
    },
  },
};

test("K4 + K3 hỗ trợ trần riêng modeRule.maxPoints, không đặt modeRule.maxPoints và gộp nhiều đợt", () => {
  expect(
    scoreParticipationMode(CUSTOM_K4_RATIO_PARAMS, {
      mode: "capped_ratio",
      numerator: 120,
      denominator: 100,
    }),
  ).toEqual({ ok: true, points: 6 });
  expect(
    scoreParticipationMode(CUSTOM_K4_RATIO_PARAMS, {
      mode: "averaged_ratio",
      rounds: [
        { numerator: 3, denominator: 6 },
        { numerator: 5, denominator: 6 },
        { numerator: 1, denominator: 6 },
      ],
    }),
  ).toEqual({ ok: true, points: 4 });
  expect(
    scoreParticipationMode(CUSTOM_K4_RATIO_PARAMS, {
      mode: "averaged_ratio",
      rounds: [
        { numerator: 1, denominator: 1 },
        { numerator: 100_000_000_000_001, denominator: 100_000_000_000_000 },
      ],
    }),
  ).toEqual({ ok: true, points: 10 });
});

// =============================================================================
// Mẫu số bằng 0 và toàn bộ nhánh lỗi biên — phủ đủ { ok: false }
// =============================================================================

test("Mẫu số bằng 0 trả thông báo lỗi tiếng Việt rõ ràng ở K3 đơn đợt, K3 rounds[i], K5 và K4+K3", () => {
  const k3Single = scoreRatioTiers(TC1_ND2_2_PARAMS, { numerator: 10, denominator: 0 });
  expect(k3Single.ok).toBe(false);
  if (!k3Single.ok) {
    expect(k3Single.error).toContain("Mẫu số");
    expect(k3Single.error).toContain("0");
  }

  const k3Rounds = scoreRatioTiers(TC1_ND2_1_PARAMS, {
    rounds: [
      { numerator: 5, denominator: 10 },
      { numerator: 3, denominator: 0 },
    ],
  });
  expect(k3Rounds.ok).toBe(false);
  if (!k3Rounds.ok) {
    expect(k3Rounds.error).toContain("Mẫu số");
    expect(k3Rounds.error).toContain("rounds[1]");
    expect(k3Rounds.error).toContain("0");
  }

  const k5Zero = scoreUnitSizeTiers(TC7_ND18_1_PARAMS, {
    unitSize: 1000,
    numerator: 10,
    denominator: 0,
  });
  expect(k5Zero.ok).toBe(false);
  if (!k5Zero.ok) {
    expect(k5Zero.error).toContain("Mẫu số");
    expect(k5Zero.error).toContain("0");
  }

  const k4k3Zero = scoreParticipationMode(TC2_ND6_3_PARAMS, {
    mode: "participation",
    numerator: 10,
    denominator: 0,
  });
  expect(k4k3Zero.ok).toBe(false);
  if (!k4k3Zero.ok) {
    expect(k4k3Zero.error).toContain("Mẫu số");
    expect(k4k3Zero.error).toContain("0");
  }
});

test("Từ chối tham số không hợp lệ hoặc sai type ở cả 3 hàm K3, K5, K6", () => {
  const validK1: K1Params = { type: "PASS_FAIL", points: 3 };

  expect(scoreRatioTiers(null as unknown as K3Params, { numerator: 1, denominator: 1 }).ok).toBe(
    false,
  );
  expect(
    scoreRatioTiers(
      { ...TC1_ND2_2_PARAMS, tiers: [] },
      { numerator: 1, denominator: 1 },
    ).ok,
  ).toBe(false);
  expect(
    scoreRatioTiers(validK1 as unknown as K3Params, { numerator: 1, denominator: 1 }).ok,
  ).toBe(false);

  expect(
    scoreUnitSizeTiers(null as unknown as K5Params, {
      unitSize: 1000,
      numerator: 10,
      denominator: 100,
    }).ok,
  ).toBe(false);
  expect(
    scoreUnitSizeTiers(
      { ...TC7_ND18_1_PARAMS, groups: [] },
      { unitSize: 1000, numerator: 10, denominator: 100 },
    ).ok,
  ).toBe(false);
  expect(
    scoreUnitSizeTiers(validK1 as unknown as K5Params, {
      unitSize: 1000,
      numerator: 10,
      denominator: 100,
    }).ok,
  ).toBe(false);

  expect(scorePointsByOccurrence(null as unknown as K6Params, { occurrences: 1 }).ok).toBe(false);
  expect(
    scorePointsByOccurrence(
      { type: "POINTS_BY_OCCURRENCE", pointsByOccurrence: [], maxPoints: 6 },
      { occurrences: 1 },
    ).ok,
  ).toBe(false);
  expect(
    scorePointsByOccurrence(validK1 as unknown as K6Params, { occurrences: 1 }).ok,
  ).toBe(false);
});

test.each([
  ["null", null],
  ["mảng", []],
  ["chuỗi", "invalid"],
  ["đối tượng rỗng", {}],
  [
    "trộn rounds và numerator/denominator",
    { numerator: 1, denominator: 2, rounds: [{ numerator: 1, denominator: 2 }] },
  ],
  ["thiếu denominator", { numerator: 10 }],
  ["thiếu numerator", { denominator: 10 }],
  ["numerator âm", { numerator: -1, denominator: 10 }],
  ["numerator NaN", { numerator: Number.NaN, denominator: 10 }],
  ["numerator Infinity", { numerator: Number.POSITIVE_INFINITY, denominator: 10 }],
  ["numerator là chuỗi", { numerator: "10", denominator: 10 }],
  ["denominator âm", { numerator: 10, denominator: -5 }],
  ["denominator NaN", { numerator: 10, denominator: Number.NaN }],
  ["denominator Infinity", { numerator: 10, denominator: Number.POSITIVE_INFINITY }],
  ["denominator là chuỗi", { numerator: 10, denominator: "10" }],
  ["rounds không phải mảng (null)", { rounds: null }],
  ["rounds không phải mảng (chuỗi)", { rounds: "10/10" }],
  ["rounds rỗng", { rounds: [] }],
  ["rounds chứa phần tử không phải đối tượng (null)", { rounds: [null] }],
  ["rounds chứa phần tử là mảng", { rounds: [[]] }],
  ["rounds chứa numerator âm", { rounds: [{ numerator: -1, denominator: 10 }] }],
  ["rounds chứa denominator âm", { rounds: [{ numerator: 1, denominator: -10 }] }],
] as const)("K3 từ chối đầu vào không hợp lệ: %s", (_label, rawInput) => {
  const result = scoreRatioTiers(TC1_ND2_1_PARAMS, rawInput as unknown as RatioTiersInput);
  expect(result.ok).toBe(false);
});

test.each([
  ["null", null],
  ["mảng", []],
  ["chuỗi", "invalid"],
  ["thiếu unitSize", { numerator: 10, denominator: 100 }],
  ["unitSize âm", { unitSize: -1, numerator: 10, denominator: 100 }],
  ["unitSize NaN", { unitSize: Number.NaN, numerator: 10, denominator: 100 }],
  ["unitSize Infinity", { unitSize: Number.POSITIVE_INFINITY, numerator: 10, denominator: 100 }],
  ["unitSize là chuỗi", { unitSize: "1000", numerator: 10, denominator: 100 }],
  ["numerator âm", { unitSize: 1000, numerator: -1, denominator: 100 }],
  ["numerator NaN", { unitSize: 1000, numerator: Number.NaN, denominator: 100 }],
  ["denominator âm", { unitSize: 1000, numerator: 10, denominator: -100 }],
  ["denominator Infinity", { unitSize: 1000, numerator: 10, denominator: Number.POSITIVE_INFINITY }],
] as const)("K5 từ chối đầu vào không hợp lệ: %s", (_label, rawInput) => {
  const result = scoreUnitSizeTiers(TC7_ND18_1_PARAMS, rawInput as unknown as UnitSizeTiersInput);
  expect(result.ok).toBe(false);
});

test.each([
  ["null", null],
  ["mảng", []],
  ["chuỗi", "invalid"],
  ["thiếu occurrences", {}],
  ["occurrences âm", { occurrences: -1 }],
  ["occurrences thập phân", { occurrences: 1.5 }],
  ["occurrences NaN", { occurrences: Number.NaN }],
  ["occurrences Infinity", { occurrences: Number.POSITIVE_INFINITY }],
  ["occurrences là chuỗi", { occurrences: "2" }],
] as const)("K6 từ chối đầu vào không hợp lệ: %s", (_label, rawInput) => {
  const result = scorePointsByOccurrence(
    TC2_ND6_1_PARAMS,
    rawInput as unknown as PointsByOccurrenceInput,
  );
  expect(result.ok).toBe(false);
});
