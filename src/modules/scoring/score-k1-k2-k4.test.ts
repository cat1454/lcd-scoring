import { expect, test } from "vitest";

import {
  scoreCountTiers,
  scoreParticipationMode,
  scorePassFail,
  type CountTiersInput,
  type K1Params,
  type K2Params,
  type K4Params,
  type ParticipationModeInput,
  type PassFailInput,
} from "./index";

const DEFAULT_SELF_EVIDENCE = ["approved_plan", "summary_report", "fanpage_link"];

function createStandardK4Params(
  maxPoints: number,
  selfPoints: number,
  participationPoints: number,
): K4Params {
  return {
    type: "PARTICIPATION_MODE",
    maxPoints,
    modes: {
      self_organized: {
        type: "PASS_FAIL",
        points: selfPoints,
        evidence: DEFAULT_SELF_EVIDENCE,
      },
      participation: {
        type: "PASS_FAIL",
        points: participationPoints,
        evidence: [],
      },
    },
  };
}

// =============================================================================
// K1 — PASS_FAIL: phủ đủ 18 điều kiện trong bộ tiêu chí chuẩn
// =============================================================================

const K1_SNAPSHOT_CASES: ReadonlyArray<readonly [code: string, points: number]> = [
  ["TC1.ND3.3", 3],
  ["TC2.ND6.2", 7],
  ["TC2.ND6.4", 10],
  ["TC2.ND7.1", 5],
  ["TC2.ND7.2", 3],
  ["TC2.ND8.3", 3],
  ["TC3.ND9.2", 3],
  ["TC3.ND10.1", 4],
  ["TC3.ND11.2", 4],
  ["TC3.ND11.3", 4],
  ["TC5.ND13.1", 3],
  ["TC5.ND14.1", 3],
  ["TC5.ND14.2", 3],
  ["TC5.ND15.1", 3],
  ["TC5.ND16.1", 3],
  ["TC5.ND16.2", 3],
  ["TC5.ND16.3", 3],
  ["TC6.ND17.1", 3],
];

test.each(K1_SNAPSHOT_CASES)(
  "K1 %s: trả 0 điểm khi không đạt và %i điểm khi đạt",
  (_code, points) => {
    const params: K1Params = { type: "PASS_FAIL", points };
    expect(scorePassFail(params, { passed: false })).toEqual({ ok: true, points: 0 });
    expect(scorePassFail(params, { passed: true })).toEqual({ ok: true, points });
  },
);

// =============================================================================
// K2 — COUNT_TIERS: phủ đủ 9 mục trong bộ tiêu chí chuẩn (8 mục thường + TC1.ND1.1)
// =============================================================================

interface K2SnapshotCase {
  code: string;
  params: K2Params;
  samples: ReadonlyArray<readonly [count: number, expected: number]>;
}

const K2_NON_WEEKLY_SNAPSHOT_CASES: readonly K2SnapshotCase[] = [
  {
    code: "TC1.ND4.2",
    params: {
      type: "COUNT_TIERS",
      maxPoints: 3,
      tiers: [
        { from: 1, points: 3 },
        { from: 0, to: 1, points: 0 },
      ],
    },
    samples: [
      [0, 0],
      [1, 3],
      [5, 3],
    ],
  },
  {
    code: "TC5.ND14.6",
    params: {
      type: "COUNT_TIERS",
      maxPoints: 15,
      tiers: [
        { from: 6, points: 15 },
        { from: 5, to: 6, points: 10 },
        { from: 0, to: 5, points: 0 },
      ],
    },
    samples: [
      [0, 0],
      [4, 0],
      [5, 10],
      [6, 15],
      [10, 15],
    ],
  },
  {
    code: "TC7.ND18.2",
    params: {
      type: "COUNT_TIERS",
      maxPoints: 5,
      tiers: [
        { from: 2, points: 5 },
        { from: 1, to: 2, points: 2 },
        { from: 0, to: 1, points: 0 },
      ],
    },
    samples: [
      [0, 0],
      [1, 2],
      [2, 5],
      [6, 5],
    ],
  },
  {
    code: "TC7.ND18.3",
    params: {
      type: "COUNT_TIERS",
      maxPoints: 5,
      tiers: [
        { from: 2, points: 5 },
        { from: 1, to: 2, points: 2 },
        { from: 0, to: 1, points: 0 },
      ],
    },
    samples: [
      [0, 0],
      [1, 2],
      [2, 5],
      [4, 5],
    ],
  },
  {
    code: "TC7.ND18.4",
    params: {
      type: "COUNT_TIERS",
      maxPoints: 5,
      tiers: [
        { from: 2, points: 5 },
        { from: 1, to: 2, points: 3 },
        { from: 0, to: 1, points: 0 },
      ],
    },
    samples: [
      [0, 0],
      [1, 3],
      [2, 5],
      [5, 5],
    ],
  },
  {
    code: "TC7.ND18.5",
    params: {
      type: "COUNT_TIERS",
      maxPoints: 3,
      tiers: [
        { from: 2, points: 3 },
        { from: 1, to: 2, points: 2 },
        { from: 0, to: 1, points: 0 },
      ],
    },
    samples: [
      [0, 0],
      [1, 2],
      [2, 3],
      [5, 3],
    ],
  },
  {
    code: "DT10",
    params: {
      type: "COUNT_TIERS",
      maxPoints: 9,
      tiers: [
        { from: 10, points: 9 },
        { from: 5, to: 10, points: 6 },
        { from: 0, to: 5, points: 0 },
      ],
    },
    samples: [
      [0, 0],
      [4, 0],
      [5, 6],
      [9, 6],
      [10, 9],
      [20, 9],
    ],
  },
  {
    code: "DT11",
    params: {
      type: "COUNT_TIERS",
      maxPoints: 15,
      tiers: [
        { from: 10, points: 15 },
        { from: 5, to: 10, points: 10 },
        { from: 1, to: 5, points: 7 },
        { from: 0, to: 1, points: 0 },
      ],
    },
    samples: [
      [0, 0],
      [1, 7],
      [4, 7],
      [5, 10],
      [9, 10],
      [10, 15],
      [25, 15],
    ],
  },
];

test.each(K2_NON_WEEKLY_SNAPSHOT_CASES)(
  "K2 $code: tính đúng mọi mốc biên dưới/trên và không vượt trần",
  ({ params, samples }) => {
    for (const [count, expected] of samples) {
      expect(scoreCountTiers(params, { count })).toEqual({ ok: true, points: expected });
    }
  },
);

const TC1_ND1_1_PARAMS: K2Params = {
  type: "COUNT_TIERS",
  maxPoints: 5,
  countingRule: { maxPerWeek: 1 },
  tiers: [
    { from: 5, points: 5 },
    { from: 2, to: 5, points: 2 },
    { from: 0, to: 2, points: 0 },
  ],
};

test.each([
  ["0 bài (mảng rỗng) được 0 điểm", [], 0],
  [
    "5 bài trong cùng 1 tuần chỉ tính 1 bài nên được 0 điểm",
    ["2026-09-07", "2026-09-08", "2026-09-09", "2026-09-10", "2026-09-11"],
    0,
  ],
  [
    "Chủ nhật và Thứ 2 kế tiếp thuộc 2 tuần khác nhau nên tính 2 bài được 2 điểm",
    ["2026-09-13", "2026-09-14"],
    2,
  ],
  [
    "Ranh giới năm 2026-12-31 (Thứ 5) và 2027-01-01 (Thứ 6) cùng tuần nên chỉ tính 1 bài",
    ["2026-12-31", "2027-01-01"],
    0,
  ],
  [
    "Qua ranh giới năm kèm Thứ 2 tuần sau 2027-01-04 tính 2 bài được 2 điểm",
    ["2026-12-31", "2027-01-01", "2027-01-04"],
    2,
  ],
  [
    "6 bài rải đều 3 tuần chỉ tính 3 bài được 2 điểm",
    ["2026-09-07", "2026-09-08", "2026-09-14", "2026-09-15", "2026-09-21", "2026-09-22"],
    2,
  ],
  [
    "4 bài ở 4 tuần khác nhau đạt biên trên của bậc 2 điểm",
    ["2026-09-07", "2026-09-14", "2026-09-21", "2026-09-28"],
    2,
  ],
  [
    "5 bài ở 5 tuần khác nhau đạt đúng mốc tối đa 5 điểm",
    ["2026-09-07", "2026-09-14", "2026-09-21", "2026-09-28", "2026-10-05"],
    5,
  ],
  [
    "10 bài trong 6 tuần tính 6 bài và không vượt trần 5 điểm",
    [
      "2026-09-07",
      "2026-09-08",
      "2026-09-14",
      "2026-09-15",
      "2026-09-21",
      "2026-09-22",
      "2026-09-28",
      "2026-09-29",
      "2026-10-05",
      "2026-10-12",
    ],
    5,
  ],
  [
    "Chấp nhận ngày nhuận hợp lệ 2028-02-29",
    ["2028-02-29", "2028-03-06"],
    2,
  ],
] as const)("K2 TC1.ND1.1 (maxPerWeek=1): %s", (_label, itemDates, expectedPoints) => {
  expect(scoreCountTiers(TC1_ND1_1_PARAMS, { itemDates })).toEqual({
    ok: true,
    points: expectedPoints,
  });
});

test("K2 hỗ trợ maxPerWeek = 2 mà không viết cứng giới hạn 1", () => {
  const params: K2Params = {
    type: "COUNT_TIERS",
    maxPoints: 5,
    countingRule: { maxPerWeek: 2 },
    tiers: [
      { from: 5, points: 5 },
      { from: 2, to: 5, points: 2 },
      { from: 0, to: 2, points: 0 },
    ],
  };
  // 5 bài cùng 1 tuần chỉ tính 2 bài -> 2 điểm
  expect(
    scoreCountTiers(params, {
      itemDates: ["2026-09-07", "2026-09-08", "2026-09-09", "2026-09-10", "2026-09-11"],
    }),
  ).toEqual({ ok: true, points: 2 });
  // 6 bài chia 3 tuần (2 bài/tuần) tính đủ 6 bài -> 5 điểm
  expect(
    scoreCountTiers(params, {
      itemDates: [
        "2026-09-07",
        "2026-09-08",
        "2026-09-14",
        "2026-09-15",
        "2026-09-21",
        "2026-09-22",
      ],
    }),
  ).toEqual({ ok: true, points: 5 });
});

test("K2 từ chối truyền count khi quy tắc có maxPerWeek", () => {
  expect(scoreCountTiers(TC1_ND1_1_PARAMS, { count: 5 })).toEqual({
    ok: false,
    error: "Quy tắc có giới hạn maxPerWeek nên cần truyền danh sách ngày itemDates.",
  });
});

// =============================================================================
// Ca biên cho ScoreTier (qua scoreCountTiers)
// =============================================================================

test("K2 ScoreTier: xử lý đúng equals, includeFrom=false, includeTo=true và biên dưới mở", () => {
  const params: K2Params = {
    type: "COUNT_TIERS",
    maxPoints: 10,
    tiers: [
      { to: 1, includeTo: true, points: 1 },
      { from: 1, includeFrom: false, to: 3, includeTo: true, points: 4 },
      { equals: 5, points: 10 },
      { from: 5, includeFrom: false, points: 8 },
    ],
  };
  expect(scoreCountTiers(params, { count: 0 })).toEqual({ ok: true, points: 1 });
  expect(scoreCountTiers(params, { count: 1 })).toEqual({ ok: true, points: 1 });
  expect(scoreCountTiers(params, { count: 2 })).toEqual({ ok: true, points: 4 });
  expect(scoreCountTiers(params, { count: 3 })).toEqual({ ok: true, points: 4 });
  // count = 4 không khớp bậc nào -> trả 0
  expect(scoreCountTiers(params, { count: 4 })).toEqual({ ok: true, points: 0 });
  expect(scoreCountTiers(params, { count: 5 })).toEqual({ ok: true, points: 10 });
  expect(scoreCountTiers(params, { count: 6 })).toEqual({ ok: true, points: 8 });
});

test("K2 ScoreTier: độc lập thứ tự mảng tiers và lấy điểm cao nhất nếu nhiều bậc khớp", () => {
  const reversedParams: K2Params = {
    type: "COUNT_TIERS",
    maxPoints: 9,
    tiers: [
      { from: 0, to: 5, points: 0 },
      { from: 5, to: 10, points: 6 },
      { from: 10, points: 9 },
    ],
  };
  expect(scoreCountTiers(reversedParams, { count: 4 })).toEqual({ ok: true, points: 0 });
  expect(scoreCountTiers(reversedParams, { count: 5 })).toEqual({ ok: true, points: 6 });
  expect(scoreCountTiers(reversedParams, { count: 10 })).toEqual({ ok: true, points: 9 });

  const overlappingParams: K2Params = {
    type: "COUNT_TIERS",
    maxPoints: 8,
    tiers: [
      { from: 1, points: 3 },
      { from: 1, points: 8 },
      { from: 1, points: 5 },
    ],
  };
  expect(scoreCountTiers(overlappingParams, { count: 2 })).toEqual({ ok: true, points: 8 });
});

test("K2 không có maxPerWeek vẫn cho phép truyền itemDates và đếm đúng số ngày hợp lệ", () => {
  const params: K2Params = {
    type: "COUNT_TIERS",
    maxPoints: 5,
    tiers: [
      { from: 2, points: 5 },
      { from: 1, to: 2, points: 2 },
      { from: 0, to: 1, points: 0 },
    ],
  };
  // 2 ngày trong cùng 1 tuần không bị cắt vì không có maxPerWeek
  expect(
    scoreCountTiers(params, { itemDates: ["2026-09-07", "2026-09-08"] }),
  ).toEqual({ ok: true, points: 5 });
  expect(scoreCountTiers(params, { itemDates: [] })).toEqual({ ok: true, points: 0 });
});

// =============================================================================
// K4 — PARTICIPATION_MODE: phủ đủ 9 điều kiện trong bộ tiêu chí chuẩn
// =============================================================================

const K4_STANDARD_SNAPSHOT_CASES: ReadonlyArray<
  readonly [code: string, maxPoints: number, selfPoints: number, participationPoints: number]
> = [
  ["TC1.ND3.1", 3, 3, 3],
  ["TC1.ND3.2", 3, 3, 2],
  ["TC1.ND4.1", 3, 3, 2],
  ["TC1.ND5.1", 3, 3, 2],
  ["TC1.ND5.2", 3, 3, 2],
  ["TC2.ND8.1", 3, 3, 1],
  ["TC3.ND11.1", 3, 3, 1],
  ["TC4.ND12.1", 4, 4, 2],
];

test.each(K4_STANDARD_SNAPSHOT_CASES)(
  "K4 %s: tính đúng khi không tham gia, tự tổ chức (%iđ) và tham gia (%iđ)",
  (_code, maxPoints, selfPoints, participationPoints) => {
    const params = createStandardK4Params(maxPoints, selfPoints, participationPoints);
    expect(scoreParticipationMode(params, { mode: null })).toEqual({ ok: true, points: 0 });
    expect(scoreParticipationMode(params, { mode: "self_organized", passed: false })).toEqual({
      ok: true,
      points: 0,
    });
    expect(scoreParticipationMode(params, { mode: "self_organized", passed: true })).toEqual({
      ok: true,
      points: selfPoints,
    });
    expect(scoreParticipationMode(params, { mode: "participation", passed: false })).toEqual({
      ok: true,
      points: 0,
    });
    expect(scoreParticipationMode(params, { mode: "participation", passed: true })).toEqual({
      ok: true,
      points: participationPoints,
    });
  },
);

test("K4 TC2.ND6.3: tự tổ chức đạt 12đ, nhánh participation (RATIO_TIERS) tính đúng và từ chối passed", () => {
  const params: K4Params = {
    type: "PARTICIPATION_MODE",
    maxPoints: 12,
    modes: {
      self_organized: {
        type: "PASS_FAIL",
        points: 12,
        evidence: DEFAULT_SELF_EVIDENCE,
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
  expect(scoreParticipationMode(params, { mode: null })).toEqual({ ok: true, points: 0 });
  expect(scoreParticipationMode(params, { mode: "self_organized", passed: true })).toEqual({
    ok: true,
    points: 12,
  });
  expect(scoreParticipationMode(params, { mode: "self_organized", passed: false })).toEqual({
    ok: true,
    points: 0,
  });
  expect(
    scoreParticipationMode(params, { mode: "participation", numerator: 20, denominator: 20 }),
  ).toEqual({ ok: true, points: 12 });
  expect(
    scoreParticipationMode(params, { mode: "participation", numerator: 25, denominator: 20 }),
  ).toEqual({ ok: true, points: 10 });
  expect(scoreParticipationMode(params, { mode: "participation", passed: true })).toEqual({
    ok: false,
    error: "Hình thức con kiểu RATIO_TIERS không nhận trường passed; cần truyền dữ liệu tỷ lệ.",
  });
});

// =============================================================================
// Ca lỗi biên tham số và đầu vào — phủ toàn bộ nhánh trả { ok: false }
// =============================================================================

const VALID_K1: K1Params = { type: "PASS_FAIL", points: 3 };
const VALID_K2: K2Params = {
  type: "COUNT_TIERS",
  maxPoints: 5,
  tiers: [{ from: 1, points: 5 }],
};
const VALID_K4: K4Params = createStandardK4Params(3, 3, 2);

test("Từ chối tham số không hợp lệ hoặc sai type ở cả 3 hàm K1, K2, K4", () => {
  expect(scorePassFail(null as unknown as K1Params, { passed: true }).ok).toBe(false);
  expect(
    scorePassFail({ type: "PASS_FAIL", points: -1 } as K1Params, { passed: true }).ok,
  ).toBe(false);
  expect(scorePassFail(VALID_K2 as unknown as K1Params, { passed: true }).ok).toBe(false);

  expect(scoreCountTiers(null as unknown as K2Params, { count: 1 }).ok).toBe(false);
  expect(
    scoreCountTiers({ type: "COUNT_TIERS", maxPoints: 5, tiers: [] }, { count: 1 }).ok,
  ).toBe(false);
  expect(scoreCountTiers(VALID_K1 as unknown as K2Params, { count: 1 }).ok).toBe(false);

  expect(scoreParticipationMode(null as unknown as K4Params, { mode: null }).ok).toBe(false);
  expect(
    scoreParticipationMode({ type: "PARTICIPATION_MODE", maxPoints: 3, modes: {} }, { mode: null })
      .ok,
  ).toBe(false);
  expect(scoreParticipationMode(VALID_K1 as unknown as K4Params, { mode: null }).ok).toBe(false);
});

test.each([
  ["null", null],
  ["mảng", []],
  ["chuỗi", "invalid"],
  ["thiếu passed", {}],
  ["passed là chuỗi", { passed: "true" }],
  ["passed là số", { passed: 1 }],
] as const)("K1 từ chối đầu vào không hợp lệ: %s", (_label, rawInput) => {
  const result = scorePassFail(VALID_K1, rawInput as unknown as PassFailInput);
  expect(result.ok).toBe(false);
});

test.each([
  ["null", null],
  ["mảng", []],
  ["chuỗi", "invalid"],
  ["bỏ trống cả count và itemDates", {}],
  ["truyền đồng thời count và itemDates", { count: 1, itemDates: ["2026-09-07"] }],
  ["count âm", { count: -1 }],
  ["count thập phân", { count: 1.5 }],
  ["count NaN", { count: Number.NaN }],
  ["count Infinity", { count: Number.POSITIVE_INFINITY }],
  ["count là chuỗi", { count: "2" }],
  ["itemDates không phải mảng (chuỗi)", { itemDates: "2026-09-07" }],
  ["itemDates không phải mảng (null)", { itemDates: null }],
] as const)("K2 từ chối đầu vào không hợp lệ: %s", (_label, rawInput) => {
  const result = scoreCountTiers(VALID_K2, rawInput as unknown as CountTiersInput);
  expect(result.ok).toBe(false);
});

test.each([
  ["chuỗi rỗng", [""]],
  ["sai dấu phân cách", ["2026/09/01"]],
  ["thiếu số 0 đệm", ["2026-9-1"]],
  ["ngày 30/02 không tồn tại", ["2026-02-30"]],
  ["năm không nhuận 2027-02-29", ["2027-02-29"]],
  ["tháng 13", ["2026-13-01"]],
  ["tháng 00", ["2026-00-10"]],
  ["ngày 00", ["2026-05-00"]],
  ["phần tử là số", [20260901]],
] as const)("K2 từ chối itemDates chứa ngày không hợp lệ: %s", (_label, badDates) => {
  const input = { itemDates: badDates } as unknown as CountTiersInput;
  expect(scoreCountTiers(TC1_ND1_1_PARAMS, input).ok).toBe(false);
  expect(scoreCountTiers(VALID_K2, input).ok).toBe(false);
});

test.each([
  ["null", null],
  ["mảng", []],
  ["chuỗi", "invalid"],
  ["thiếu mode", {}],
  ["mode là số", { mode: 123, passed: true }],
  ["mode chuỗi rỗng", { mode: "", passed: true }],
  ["mode không tồn tại", { mode: "unknown_mode", passed: true }],
  ["mode trùng khóa prototype toString", { mode: "toString", passed: true }],
  ["mode trùng khóa prototype constructor", { mode: "constructor", passed: true }],
  ["thiếu passed", { mode: "self_organized" }],
  ["passed sai kiểu chuỗi", { mode: "self_organized", passed: "true" }],
] as const)("K4 từ chối đầu vào không hợp lệ: %s", (_label, rawInput) => {
  const result = scoreParticipationMode(VALID_K4, rawInput as unknown as ParticipationModeInput);
  expect(result.ok).toBe(false);
});

test.each([
  [
    "truyền kèm numerator và denominator",
    { mode: "self_organized", passed: true, numerator: 10, denominator: 10 },
  ],
  ["chỉ truyền numerator và denominator", { mode: "self_organized", numerator: 10, denominator: 10 }],
  [
    "truyền kèm rounds",
    { mode: "self_organized", passed: true, rounds: [{ numerator: 10, denominator: 10 }] },
  ],
] as const)("K4 nhánh PASS_FAIL từ chối khi truyền kèm dữ liệu tỷ lệ: %s", (_label, rawInput) => {
  expect(
    scoreParticipationMode(VALID_K4, rawInput as unknown as ParticipationModeInput),
  ).toEqual({
    ok: false,
    error: "Hình thức con kiểu PASS_FAIL không nhận dữ liệu tỷ lệ.",
  });
});
