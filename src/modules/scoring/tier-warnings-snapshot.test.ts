import { expect, test } from "vitest";
import {
  checkScoringParamsWarnings,
  validateScoringParams,
  type ScoringParams,
} from "./index";

interface SnapshotRuleCase {
  code: string;
  params: ScoringParams;
}

const COUNT_TIER_CONFIGS: SnapshotRuleCase[] = [
  {
    code: "TC1.ND1.1",
    params: {
      type: "COUNT_TIERS",
      maxPoints: 5,
      countingRule: { maxPerWeek: 1 },
      tiers: [
        { from: 5, points: 5 },
        { from: 2, to: 5, points: 2 },
        { from: 0, to: 2, points: 0 },
      ],
    },
  },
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
  },
];

const RATIO_TIER_CONFIGS: SnapshotRuleCase[] = [
  {
    code: "TC1.ND2.1",
    params: {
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
    },
  },
  {
    code: "TC1.ND2.2",
    params: {
      type: "RATIO_TIERS",
      maxPoints: 3,
      numerator: "shared_post_count",
      denominator: "assigned_post_count",
      tiers: [
        { from: 100, points: 3 },
        { from: 70, to: 100, points: 2 },
        { from: 0, to: 70, points: 0 },
      ],
    },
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
  },
];

const COMPLEX_TIER_CONFIGS: SnapshotRuleCase[] = [
  {
    code: "TC7.ND18.1",
    params: {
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
    },
  },
  {
    code: "TC2.ND6.3",
    params: {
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
    },
  },
];

function makeSimpleK4(
  code: string,
  maxPoints: number,
  selfPoints: number,
  participationPoints: number,
): SnapshotRuleCase {
  return {
    code,
    params: {
      type: "PARTICIPATION_MODE",
      maxPoints,
      modes: {
        self_organized: {
          type: "PASS_FAIL",
          points: selfPoints,
          evidence: ["approved_plan", "summary_report", "fanpage_link"],
        },
        participation: {
          type: "PASS_FAIL",
          points: participationPoints,
          evidence: [],
        },
      },
    },
  };
}

const OTHER_SNAPSHOT_CONFIGS: SnapshotRuleCase[] = [
  makeSimpleK4("TC1.ND3.1", 3, 3, 3),
  makeSimpleK4("TC1.ND3.2", 3, 3, 2),
  makeSimpleK4("TC1.ND4.1", 3, 3, 2),
  makeSimpleK4("TC1.ND5.1", 3, 3, 2),
  makeSimpleK4("TC1.ND5.2", 3, 3, 2),
  makeSimpleK4("TC2.ND8.1", 3, 3, 1),
  makeSimpleK4("TC3.ND11.1", 3, 3, 1),
  makeSimpleK4("TC4.ND12.1", 4, 4, 2),
  {
    code: "TC2.ND6.1",
    params: { type: "POINTS_BY_OCCURRENCE", pointsByOccurrence: [1, 1, 2, 2], maxPoints: 6 },
  },
  {
    code: "TC3.ND9.1",
    params: {
      type: "QUALITATIVE_LEVEL",
      maxPoints: 3,
      levels: [
        { code: "verified_result", points: 3, description: "Có tổ chức và có kết quả cụ thể" },
        { code: "paper_only", points: 2, description: "Chỉ có kế hoạch, thư ngỏ hoặc share bài" },
        { code: "not_met", points: 0, description: "Không đạt điều kiện" },
      ],
    },
  },
  { code: "DT1", params: { type: "CAPPED_PER_ITEM", pointsPerItem: 5, maxPoints: 10 } },
  { code: "DT2", params: { type: "CAPPED_PER_ITEM", pointsPerItem: 7, maxPoints: 21 } },
  { code: "DT4", params: { type: "CAPPED_PER_ITEM", pointsPerItem: 3, maxPoints: 9 } },
  { code: "DT5", params: { type: "CAPPED_PER_ITEM", pointsPerItem: 2, maxPoints: 8 } },
  { code: "DT6", params: { type: "CAPPED_PER_ITEM", pointsPerItem: 1, maxPoints: 8 } },
  { code: "DT12", params: { type: "CAPPED_PER_ITEM", pointsPerItem: 7, maxPoints: 15 } },
  { code: "DT13", params: { type: "CAPPED_PER_ITEM", pointsPerItem: 5, maxPoints: 15 } },
  {
    code: "DT14",
    params: { type: "CAPPED_PER_ITEM", pointsByCategory: { individual: 2, team: 4 }, maxPoints: 8 },
  },
  {
    code: "DT7",
    params: {
      type: "AWARD_RANK",
      aggregation: "max",
      maxPoints: 10,
      pointsByRank: { first: 10, second: 7, third: 5, consolation: 3 },
    },
  },
  {
    code: "DT8",
    params: {
      type: "AWARD_RANK",
      aggregation: "sum",
      maxPoints: 15,
      pointsByRank: { first: 5, second: 4, third: 3, consolation: 2 },
    },
  },
  {
    code: "DT9",
    params: {
      type: "AWARD_RANK",
      aggregation: "sum",
      maxPoints: 15,
      pointsByRank: { first: 4, second: 3, third: 2, consolation: 1 },
    },
  },
  { code: "TC1.ND3.3", params: { type: "PASS_FAIL", points: 3 } },
  { code: "TC2.ND6.2", params: { type: "PASS_FAIL", points: 7 } },
  { code: "TC2.ND6.4", params: { type: "PASS_FAIL", points: 10 } },
  { code: "TC2.ND7.1", params: { type: "PASS_FAIL", points: 5 } },
  { code: "TC2.ND7.2", params: { type: "PASS_FAIL", points: 3 } },
  { code: "TC2.ND8.3", params: { type: "PASS_FAIL", points: 3 } },
  { code: "TC3.ND9.2", params: { type: "PASS_FAIL", points: 3 } },
  { code: "TC3.ND10.1", params: { type: "PASS_FAIL", points: 4 } },
  { code: "TC3.ND11.2", params: { type: "PASS_FAIL", points: 4 } },
  { code: "TC3.ND11.3", params: { type: "PASS_FAIL", points: 4 } },
  { code: "TC5.ND13.1", params: { type: "PASS_FAIL", points: 3 } },
  { code: "TC5.ND14.1", params: { type: "PASS_FAIL", points: 3 } },
  { code: "TC5.ND14.2", params: { type: "PASS_FAIL", points: 3 } },
  { code: "TC5.ND15.1", params: { type: "PASS_FAIL", points: 3 } },
  { code: "TC5.ND16.1", params: { type: "PASS_FAIL", points: 3 } },
  { code: "TC5.ND16.2", params: { type: "PASS_FAIL", points: 3 } },
  { code: "TC5.ND16.3", params: { type: "PASS_FAIL", points: 3 } },
  { code: "TC6.ND17.1", params: { type: "PASS_FAIL", points: 3 } },
  { code: "TRU1", params: { type: "VIOLATION_DEDUCTION", pointsPerViolation: 2 } },
];

test("đủ toàn bộ 18 cấu hình có bảng bậc và 58 cấu hình chuẩn đều không có cảnh báo", () => {
  const tieredConfigs = [...COUNT_TIER_CONFIGS, ...RATIO_TIER_CONFIGS, ...COMPLEX_TIER_CONFIGS];
  const allConfigs = [...tieredConfigs, ...OTHER_SNAPSHOT_CONFIGS];
  expect(tieredConfigs).toHaveLength(18);
  expect(allConfigs).toHaveLength(58);
  for (const item of allConfigs) {
    expect(validateScoringParams(item.params).valid, `${item.code} phải hợp lệ`).toBe(true);
    expect(checkScoringParamsWarnings(item.params), `${item.code} không được có cảnh báo`).toEqual(
      [],
    );
  }
});
