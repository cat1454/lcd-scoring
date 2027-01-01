import { expect, test } from "vitest";
import {
  checkScoringParamsWarnings,
  checkTierTable,
  type K3Params,
  type K5Params,
  type ScoringParams,
  type UnitSizeGroup,
} from "./index";

function makeRatioParams(tiers: K3Params["tiers"], maxPoints = 5): K3Params {
  return {
    type: "RATIO_TIERS",
    numerator: "participant_count",
    denominator: "member_count",
    tiers,
    maxPoints,
  };
}

function makeUnitSizeParams(groups: UnitSizeGroup[], maxPoints = 5): K5Params {
  return {
    type: "UNIT_SIZE_TIERS",
    maxPoints,
    grouping: { attribute: "member_count", cutoffDate: "period_open_date" },
    numerator: "participant_count",
    denominator: "member_count",
    groups,
  };
}

const VALID_UNIT_TIERS = [
  { from: 10, points: 5 },
  { from: 0, to: 10, points: 0 },
];

test("bỏ sót đúng mốc 10% trên RATIO_TIERS trả TIER_GAP tại [10, 10]", () => {
  const params = makeRatioParams([
    { from: 5, to: 10, points: 2 },
    { from: 10, includeFrom: false, points: 5 },
  ]);
  const warnings = checkScoringParamsWarnings(params);
  expect(warnings).toHaveLength(1);
  expect(warnings[0]).toMatchObject({
    kind: "TIER_GAP",
    path: "tiers",
    range: { from: 10, to: 10, includeFrom: true, includeTo: true },
  });
  expect(warnings[0].message).toContain("10");
});

test("bỏ sót khoảng [70, 100) và bỏ sót đúng mốc 100% trên miền liên tục", () => {
  const gapInterval = checkTierTable([
    { from: 50, to: 70, points: 1 },
    { from: 100, points: 3 },
  ]);
  expect(gapInterval).toHaveLength(1);
  expect(gapInterval[0]).toMatchObject({
    kind: "TIER_GAP",
    path: "tiers",
    range: { from: 70, to: 100, includeFrom: true, includeTo: false },
  });

  const gapExact100 = checkTierTable([
    { from: 70, to: 100, points: 2 },
    { from: 100, includeFrom: false, points: 3 },
  ]);
  expect(gapExact100).toHaveLength(1);
  expect(gapExact100[0]).toMatchObject({
    kind: "TIER_GAP",
    range: { from: 100, to: 100, includeFrom: true, includeTo: true },
  });
});

test("bỏ sót khoảng mở-đóng (70, 100] trên miền liên tục", () => {
  const warnings = checkTierTable([
    { from: 50, to: 70, includeTo: true, points: 1 },
    { from: 100, includeFrom: false, points: 3 },
  ]);
  expect(warnings).toHaveLength(1);
  expect(warnings[0]).toMatchObject({
    kind: "TIER_GAP",
    range: { from: 70, to: 100, includeFrom: false, includeTo: true },
  });
});

test("hai bậc trùng nhau cùng equals: 1 trên cả miền liên tục và miền số nguyên", () => {
  const tiers = [
    { equals: 1, points: 2 },
    { equals: 1, points: 3 },
  ];
  const continuous = checkTierTable(tiers, { integerDomain: false });
  expect(continuous).toHaveLength(1);
  expect(continuous[0]).toMatchObject({
    kind: "TIER_OVERLAP",
    range: { from: 1, to: 1, includeFrom: true, includeTo: true },
  });

  const integer = checkTierTable(tiers, { integerDomain: true });
  expect(integer).toHaveLength(1);
  expect(integer[0]).toMatchObject({
    kind: "TIER_OVERLAP",
    range: { from: 1, to: 1, includeFrom: true, includeTo: true },
  });
});

test("equals: 100 trùng với [100, +∞) và hai bậc cùng nhận biên 70%", () => {
  const overlap100 = checkTierTable([
    { equals: 100, points: 12 },
    { from: 100, points: 10 },
  ]);
  expect(overlap100).toHaveLength(1);
  expect(overlap100[0]).toMatchObject({
    kind: "TIER_OVERLAP",
    range: { from: 100, to: 100, includeFrom: true, includeTo: true },
  });

  const overlap70 = checkTierTable([
    { from: 50, to: 70, includeTo: true, points: 1 },
    { from: 70, to: 100, points: 2 },
  ]);
  expect(overlap70).toHaveLength(1);
  expect(overlap70[0]).toMatchObject({
    kind: "TIER_OVERLAP",
    range: { from: 70, to: 70, includeFrom: true, includeTo: true },
  });
});

test("hai bậc chồng khoảng [0, 70) và [50, 100) trả đúng phần giao [50, 70)", () => {
  const warnings = checkTierTable([
    { from: 0, to: 70, points: 1 },
    { from: 50, to: 100, points: 2 },
  ]);
  expect(warnings).toHaveLength(1);
  expect(warnings[0]).toMatchObject({
    kind: "TIER_OVERLAP",
    range: { from: 50, to: 70, includeFrom: true, includeTo: false },
  });
});

test("hai bậc mở biên dưới { to: 30 } và { to: 50 } trả range thuần JSON không dùng Infinity", () => {
  const continuous = checkTierTable([
    { to: 30, points: 1 },
    { to: 50, points: 2 },
  ]);
  expect(continuous).toHaveLength(1);
  expect(continuous[0].kind).toBe("TIER_OVERLAP");
  expect(continuous[0].range).toStrictEqual({
    to: 30,
    includeFrom: false,
    includeTo: false,
  });
  expect(continuous[0].range?.from).toBeUndefined();
  expect(JSON.parse(JSON.stringify(continuous))).toStrictEqual(continuous);

  const integer = checkTierTable(
    [
      { to: 30, points: 1 },
      { to: 50, points: 2 },
    ],
    { integerDomain: true },
  );
  expect(integer).toHaveLength(1);
  expect(integer[0].range).toStrictEqual({
    to: 29,
    includeFrom: false,
    includeTo: true,
  });
});

test("bậc bao trọn [0, 100), [20, 50), [80, 120) không báo hở giả ở [50, 80)", () => {
  const warnings = checkTierTable([
    { from: 0, to: 100, points: 2 },
    { from: 20, to: 50, points: 1 },
    { from: 80, to: 120, points: 3 },
  ]);
  expect(warnings.map((w) => w.kind)).toEqual(["TIER_OVERLAP", "TIER_OVERLAP"]);
  expect(warnings[0].range).toStrictEqual({
    from: 20,
    to: 50,
    includeFrom: true,
    includeTo: false,
  });
  expect(warnings[1].range).toStrictEqual({
    from: 80,
    to: 100,
    includeFrom: true,
    includeTo: false,
  });
});

test("miền số nguyên COUNT_TIERS liền nhau qua số nguyên hợp lệ và không báo hở dưới bậc thấp nhất", () => {
  const adjacent = checkTierTable(
    [
      { from: 1, to: 4, includeTo: true, points: 2 },
      { equals: 5, points: 3 },
      { from: 6, points: 5 },
    ],
    { integerDomain: true },
  );
  expect(adjacent).toEqual([]);

  const startsAtTwo = checkScoringParamsWarnings({
    type: "COUNT_TIERS",
    maxPoints: 5,
    tiers: [
      { from: 2, to: 5, points: 2 },
      { from: 5, points: 5 },
    ],
  });
  expect(startsAtTwo).toEqual([]);
});

test("miền số nguyên COUNT_TIERS phát hiện thiếu đúng 5 và chồng tại 5", () => {
  const missingFive = checkScoringParamsWarnings({
    type: "COUNT_TIERS",
    maxPoints: 5,
    tiers: [
      { from: 2, to: 5, points: 2 },
      { from: 6, points: 5 },
    ],
  });
  expect(missingFive).toHaveLength(1);
  expect(missingFive[0]).toMatchObject({
    kind: "TIER_GAP",
    path: "tiers",
    range: { from: 5, to: 5, includeFrom: true, includeTo: true },
  });

  const overlapFive = checkScoringParamsWarnings({
    type: "COUNT_TIERS",
    maxPoints: 5,
    tiers: [
      { from: 1, to: 6, points: 2 },
      { from: 5, points: 5 },
    ],
  });
  expect(overlapFive).toHaveLength(1);
  expect(overlapFive[0]).toMatchObject({
    kind: "TIER_OVERLAP",
    path: "tiers",
    range: { from: 5, to: 5, includeFrom: true, includeTo: true },
  });
});

test("trần cao hơn điểm cao nhất có thể đạt trên COUNT_TIERS và RATIO_TIERS", () => {
  const countWarnings = checkScoringParamsWarnings({
    type: "COUNT_TIERS",
    maxPoints: 15,
    tiers: [
      { from: 5, points: 10 },
      { from: 0, to: 5, points: 0 },
    ],
  });
  expect(countWarnings).toHaveLength(1);
  expect(countWarnings[0]).toMatchObject({
    kind: "UNREACHABLE_MAX_POINTS",
    path: "maxPoints",
  });

  const ratioWarnings = checkScoringParamsWarnings(
    makeRatioParams(
      [
        { from: 50, points: 3 },
        { from: 0, to: 50, points: 0 },
      ],
      5,
    ),
  );
  expect(ratioWarnings).toHaveLength(1);
  expect(ratioWarnings[0]).toMatchObject({
    kind: "UNREACHABLE_MAX_POINTS",
    path: "maxPoints",
  });
});

test("PARTICIPATION_MODE so trần chung với hình thức cao nhất và kiểm tra nhánh con RATIO_TIERS", () => {
  const validDifferentModes = checkScoringParamsWarnings({
    type: "PARTICIPATION_MODE",
    maxPoints: 3,
    modes: {
      self_organized: { type: "PASS_FAIL", points: 3, evidence: [] },
      participation: { type: "PASS_FAIL", points: 2, evidence: [] },
    },
  });
  expect(validDifferentModes).toEqual([]);

  const unreachableOverall = checkScoringParamsWarnings({
    type: "PARTICIPATION_MODE",
    maxPoints: 3,
    modes: {
      self_organized: { type: "PASS_FAIL", points: 2, evidence: [] },
      participation: { type: "PASS_FAIL", points: 2, evidence: [] },
    },
  });
  expect(unreachableOverall).toHaveLength(1);
  expect(unreachableOverall[0]).toMatchObject({
    kind: "UNREACHABLE_MAX_POINTS",
    path: "maxPoints",
  });
});

test("PARTICIPATION_MODE cảnh báo trần riêng và bảng bậc hở của nhánh con RATIO_TIERS", () => {
  const warnings = checkScoringParamsWarnings({
    type: "PARTICIPATION_MODE",
    maxPoints: 12,
    modes: {
      self_organized: { type: "PASS_FAIL", points: 12, evidence: [] },
      participation: {
        type: "RATIO_TIERS",
        numerator: "participant_count",
        denominator: "assigned_count",
        maxPoints: 10,
        evidence: [],
        tiers: [
          { from: 0, to: 50, points: 0 },
          { from: 70, points: 8 },
        ],
      },
    },
  });
  expect(warnings).toHaveLength(2);
  expect(warnings[0]).toMatchObject({
    kind: "TIER_GAP",
    path: "modes.participation.tiers",
    range: { from: 50, to: 70, includeFrom: true, includeTo: false },
  });
  expect(warnings[1]).toMatchObject({
    kind: "UNREACHABLE_MAX_POINTS",
    path: "modes.participation.maxPoints",
  });
});

test("POINTS_BY_OCCURRENCE và QUALITATIVE_LEVEL cảnh báo khi trần vượt điểm tối đa", () => {
  const k6Warnings = checkScoringParamsWarnings({
    type: "POINTS_BY_OCCURRENCE",
    pointsByOccurrence: [1, 1, 2, 2],
    maxPoints: 8,
  });
  expect(k6Warnings).toHaveLength(1);
  expect(k6Warnings[0]).toMatchObject({
    kind: "UNREACHABLE_MAX_POINTS",
    path: "maxPoints",
  });

  const k9Warnings = checkScoringParamsWarnings({
    type: "QUALITATIVE_LEVEL",
    maxPoints: 5,
    levels: [
      { code: "good", description: "Tốt", points: 3 },
      { code: "none", description: "Không đạt", points: 0 },
    ],
  });
  expect(k9Warnings).toHaveLength(1);
  expect(k9Warnings[0]).toMatchObject({
    kind: "UNREACHABLE_MAX_POINTS",
    path: "maxPoints",
  });
});

test("AWARD_RANK kiểm tra trần đúng theo chế độ max và sum", () => {
  const maxModeWarning = checkScoringParamsWarnings({
    type: "AWARD_RANK",
    aggregation: "max",
    maxPoints: 15,
    pointsByRank: { first: 10, second: 7, third: 5, consolation: 3 },
  });
  expect(maxModeWarning).toHaveLength(1);
  expect(maxModeWarning[0].kind).toBe("UNREACHABLE_MAX_POINTS");

  const sumModeValid = checkScoringParamsWarnings({
    type: "AWARD_RANK",
    aggregation: "sum",
    maxPoints: 15,
    pointsByRank: { first: 5, second: 4, third: 3, consolation: 2 },
  });
  expect(sumModeValid).toEqual([]);

  const sumModeAllZero = checkScoringParamsWarnings({
    type: "AWARD_RANK",
    aggregation: "sum",
    maxPoints: 5,
    pointsByRank: { first: 0, second: 0, third: 0, consolation: 0 },
  });
  expect(sumModeAllZero).toHaveLength(1);
  expect(sumModeAllZero[0].kind).toBe("UNREACHABLE_MAX_POINTS");
});

test("CAPPED_PER_ITEM, PASS_FAIL, VIOLATION_DEDUCTION và MANUAL_ENTRY không phát sinh cảnh báo trần", () => {
  const cases: ScoringParams[] = [
    { type: "CAPPED_PER_ITEM", pointsPerItem: 7, maxPoints: 15 },
    { type: "PASS_FAIL", points: 3 },
    { type: "VIOLATION_DEDUCTION", pointsPerViolation: 2 },
    { type: "MANUAL_ENTRY", maxPoints: 10 },
  ];
  for (const params of cases) {
    expect(checkScoringParamsWarnings(params)).toEqual([]);
  }
});

test("UNIT_SIZE_TIERS bắt hai nhóm trùng điều kiện >= 1000 cả hở [0, 999] lẫn chồng [1000, +∞)", () => {
  const params = makeUnitSizeParams([
    { condition: { operator: ">=", threshold: 1000 }, tiers: VALID_UNIT_TIERS },
    { condition: { operator: ">=", threshold: 1000 }, tiers: VALID_UNIT_TIERS },
  ]);
  const warnings = checkScoringParamsWarnings(params);
  expect(warnings).toHaveLength(2);
  expect(warnings[0]).toMatchObject({
    kind: "UNIT_SIZE_GROUP_GAP",
    path: "groups",
    range: { from: 0, to: 999, includeFrom: true, includeTo: true },
  });
  expect(warnings[1]).toMatchObject({
    kind: "UNIT_SIZE_GROUP_OVERLAP",
    path: "groups",
  });
  expect(warnings[1].range).toStrictEqual({
    from: 1000,
    includeFrom: true,
    includeTo: false,
  });
  expect(warnings[1].range?.to).toBeUndefined();
});

test("UNIT_SIZE_TIERS bắt chồng biên >= 1000 & <= 1000 và hở đúng 999 (>= 1000 & < 999)", () => {
  const overlapAt1000 = checkScoringParamsWarnings(
    makeUnitSizeParams([
      { condition: { operator: ">=", threshold: 1000 }, tiers: VALID_UNIT_TIERS },
      { condition: { operator: "<=", threshold: 1000 }, tiers: VALID_UNIT_TIERS },
    ]),
  );
  expect(overlapAt1000).toHaveLength(1);
  expect(overlapAt1000[0]).toMatchObject({
    kind: "UNIT_SIZE_GROUP_OVERLAP",
    path: "groups",
    range: { from: 1000, to: 1000, includeFrom: true, includeTo: true },
  });

  const gapAt999 = checkScoringParamsWarnings(
    makeUnitSizeParams([
      { condition: { operator: ">=", threshold: 1000 }, tiers: VALID_UNIT_TIERS },
      { condition: { operator: "<", threshold: 999 }, tiers: VALID_UNIT_TIERS },
    ]),
  );
  expect(gapAt999).toHaveLength(1);
  expect(gapAt999[0]).toMatchObject({
    kind: "UNIT_SIZE_GROUP_GAP",
    path: "groups",
    range: { from: 999, to: 999, includeFrom: true, includeTo: true },
  });
});

test("UNIT_SIZE_TIERS vừa khít >= 1000 & < 1000, ngưỡng lẻ < 999.5, và hở đuôi trên", () => {
  const exactFit = checkScoringParamsWarnings(
    makeUnitSizeParams([
      { condition: { operator: ">=", threshold: 1000 }, tiers: VALID_UNIT_TIERS },
      { condition: { operator: "<", threshold: 1000 }, tiers: VALID_UNIT_TIERS },
    ]),
  );
  expect(exactFit).toEqual([]);

  const fractionalFit = checkScoringParamsWarnings(
    makeUnitSizeParams([
      { condition: { operator: ">=", threshold: 1000 }, tiers: VALID_UNIT_TIERS },
      { condition: { operator: "<", threshold: 999.5 }, tiers: VALID_UNIT_TIERS },
    ]),
  );
  expect(fractionalFit).toEqual([]);

  const missingUpperTail = checkScoringParamsWarnings(
    makeUnitSizeParams([
      { condition: { operator: "<", threshold: 1000 }, tiers: VALID_UNIT_TIERS },
    ]),
  );
  expect(missingUpperTail).toHaveLength(1);
  expect(missingUpperTail[0]).toMatchObject({
    kind: "UNIT_SIZE_GROUP_GAP",
    path: "groups",
    range: { from: 1000, includeFrom: true, includeTo: false },
  });
});

test("UNIT_SIZE_TIERS kiểm tra bảng bậc trong từng nhóm và trần không đạt tới", () => {
  const params = makeUnitSizeParams(
    [
      {
        condition: { operator: ">=", threshold: 1000 },
        tiers: [
          { from: 0, to: 5, points: 0 },
          { from: 10, points: 3 },
        ],
      },
      {
        condition: { operator: "<", threshold: 1000 },
        tiers: [
          { from: 0, to: 10, points: 0 },
          { from: 10, points: 3 },
        ],
      },
    ],
    5,
  );
  const warnings = checkScoringParamsWarnings(params);
  expect(warnings).toHaveLength(2);
  expect(warnings[0]).toMatchObject({
    kind: "TIER_GAP",
    path: "groups[0].tiers",
    range: { from: 5, to: 10, includeFrom: true, includeTo: false },
  });
  expect(warnings[1]).toMatchObject({
    kind: "UNREACHABLE_MAX_POINTS",
    path: "maxPoints",
  });
});

test("ca biên an toàn: tham số không hợp lệ, mảng bậc rỗng và mảng 1 bậc trả mảng rỗng", () => {
  expect(checkTierTable([])).toEqual([]);
  expect(checkTierTable([{ from: 0, points: 5 }])).toEqual([]);
  expect(checkTierTable([{ from: 0, points: 5 }], { integerDomain: true })).toEqual([]);
  expect(checkScoringParamsWarnings(null as unknown as ScoringParams)).toEqual([]);
  expect(
    checkScoringParamsWarnings({
      type: "COUNT_TIERS",
      maxPoints: -1,
      tiers: [],
    } as unknown as ScoringParams),
  ).toEqual([]);
});

test("checkTierTable giữ nguyên path tùy chỉnh khi trả cảnh báo", () => {
  const warnings = checkTierTable(
    [
      { from: 0, to: 10, points: 1 },
      { from: 20, points: 2 },
    ],
    { path: "groups[1].tiers" },
  );
  expect(warnings).toHaveLength(1);
  expect(warnings[0].path).toBe("groups[1].tiers");
});
