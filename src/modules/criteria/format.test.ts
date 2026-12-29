import { describe, expect, it } from "vitest";

import { describeAwardTitle, formatDate, formatDateTime } from "./format";
import type { AwardTitleDraft } from "./types";

const title = (change: Partial<AwardTitleDraft>): AwardTitleDraft => ({
  code: "x", name: "X", position: 1, minTotalScore: null, quotaPercent: null, tieBreakers: [], ...change,
});

describe("describeAwardTitle", () => {
  const excellent = title({ minTotalScore: 80, quotaPercent: 20 });
  const advanced = title({ minTotalScore: 80 });
  const notAchieved = title({});

  it.each([
    [excellent, "Tốt nhất, tối đa 20% số đơn vị đạt từ 80 điểm, làm tròn xuống"],
    [advanced, "Tổng điểm từ 80 trở lên"],
    [notAchieved, "Tổng điểm dưới 80"],
  ])("viết câu từ số trong cấu hình", (award, expected) => {
    expect(describeAwardTitle(award, [excellent, advanced, notAchieved])).toBe(expected);
  });
});

it("ngày giờ hiện theo kiểu Việt Nam, giờ Việt Nam", () => {
  expect(formatDate("2027-08-07")).toBe("07/08/2027");
  expect(formatDateTime(new Date("2026-12-31T18:05:00Z"))).toMatch(/01:05.*0?1\/0?1\/(20)?27/);
});
