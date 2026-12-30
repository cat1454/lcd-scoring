import { describe, expect, it } from "vitest";

import type { ScoreTier, ThresholdCondition } from "@/modules/scoring";

import { findTierProblems } from "./tier-check";

const count = (tiers: ScoreTier[]) => findTierProblems({ type: "COUNT_TIERS", maxPoints: 5, tiers });
const ratio = (tiers: ScoreTier[]) =>
  findTierProblems({ type: "RATIO_TIERS", numerator: "a", denominator: "b", maxPoints: 5, tiers });

describe("bậc theo số lượng", () => {
  it.each<[string, ScoreTier[], string[]]>([
    ["liền nhau", [{ from: 5, points: 5 }, { from: 2, to: 5, points: 2 }], []],
    ["liền nhau qua số nguyên", [{ from: 6, points: 5 }, { equals: 5, points: 3 }, { from: 1, to: 4, includeTo: true, points: 1 }], []],
    ["chồng nhau", [{ from: 5, points: 5 }, { from: 1, to: 6, points: 2 }], ["các bậc chồng nhau ở mốc 5."]],
    ["thiếu đúng 5", [{ from: 6, points: 5 }, { from: 2, to: 5, points: 2 }], ["các bậc để hở ở mốc 4."]],
  ])("%s", (_name, tiers, expected) => expect(count(tiers)).toEqual(expected));
});

describe("bậc theo tỷ lệ", () => {
  it.each<[string, ScoreTier[], string[]]>([
    ["đúng 100% nằm giữa hai bậc mở", [{ from: 100, includeFrom: false, points: 4 }, { equals: 100, points: 5 }, { from: 70, to: 100, points: 2 }], []],
    ["bỏ sót đúng 100%", [{ from: 100, includeFrom: false, points: 5 }, { from: 70, to: 100, points: 2 }], ["các bậc để hở ở mốc 100."]],
    ["hở một khoảng", [{ from: 100, points: 5 }, { from: 50, to: 70, points: 2 }], ["các bậc để hở ở mốc 70."]],
    ["hai bậc cùng nhận 70%", [{ from: 70, points: 5 }, { from: 50, to: 70, includeTo: true, points: 2 }], ["các bậc chồng nhau ở mốc 70."]],
  ])("%s", (_name, tiers, expected) => expect(ratio(tiers)).toEqual(expected));
});

it("kiểm cả bậc trong từng hình thức", () => {
  const tiers = [{ from: 1, points: 5 }, { from: 0, to: 2, points: 0 }];
  expect(
    findTierProblems({
      type: "PARTICIPATION_MODE", maxPoints: 5,
      modes: { participation: { type: "RATIO_TIERS", numerator: "a", denominator: "b", maxPoints: 5, evidence: [], tiers } },
    }),
  ).toEqual(["các bậc chồng nhau ở mốc 1."]);
});

describe("nhóm quy mô", () => {
  const groups = (condition: ThresholdCondition, tiers: ScoreTier[] = [{ from: 0, points: 5 }]) =>
    findTierProblems({
      type: "UNIT_SIZE_TIERS", maxPoints: 5, numerator: "a", denominator: "b",
      grouping: { attribute: "member_count", cutoffDate: "period_open_date" },
      groups: [
        { condition: { operator: ">=", threshold: 1000 }, tiers },
        { condition, tiers },
      ],
    });

  it("dưới 1000 và từ 1000 thì vừa khít", () => expect(groups({ operator: "<", threshold: 1000 })).toEqual([]));

  it("ngưỡng lẻ nhưng vừa khít với số người nguyên thì không báo", () => {
    expect(groups({ operator: "<", threshold: 999.5 })).toEqual([]);
  });

  it("đúng 1000 thuộc cả hai nhóm thì báo", () => {
    expect(groups({ operator: "<=", threshold: 1000 })).toEqual(["đơn vị có 1000 người thuộc 2 nhóm quy mô."]);
  });

  it("đúng 999 không thuộc nhóm nào thì báo", () => {
    expect(groups({ operator: "<", threshold: 999 })).toEqual(["đơn vị có 999 người không thuộc nhóm quy mô nào."]);
  });

  it("bảng bậc trong nhóm cũng được kiểm", () => {
    expect(groups({ operator: "<", threshold: 1000 }, [{ from: 1, points: 5 }, { from: 0, to: 2, points: 0 }])).toHaveLength(2);
  });
});
