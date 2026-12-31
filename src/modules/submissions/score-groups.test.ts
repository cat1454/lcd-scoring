import { describe, expect, it } from "vitest";

import { getGroupMaxPoints, getSchoolMaxPoints, sumGroupScores, toScoreGroups } from "./score-groups";
import type { BonusGroup, Condition, Criterion } from "./types";

const PHOTO = { url: "https://drive.google.com/file/d/anh/view", evidenceNames: ["link_or_photo"] };

function bonus(number: string, maxPoints: number, changes: Partial<Condition> = {}): Condition {
  return {
    code: `DT${number}`,
    kind: "bonus",
    number,
    title: `Mục thưởng ${number}`,
    maxPoints,
    requiresDeclaration: true,
    requiredEvidence: ["link_or_photo"],
    countsActivityOnce: false,
    status: "not_submitted",
    entry: { links: [PHOTO], activities: [] },
    ...changes,
  };
}

const CRITERIA: Criterion[] = [{ code: "TC1", number: 1, title: "Công tác giáo dục", sections: [] }];
const bySchool = bonus("1", 10, { requiresDeclaration: false });
const notDeclared = bonus("6", 8, { entry: { links: [], activities: [] } });
const groupOf = (items: Condition[], cap: number) => {
  const group: BonusGroup = { items, cap };
  return toScoreGroups(CRITERIA, group)[1];
};

describe("toScoreGroups", () => {
  it("mỗi tiêu chí một nhóm, điểm thưởng là nhóm cuối kèm trần chung", () => {
    const groups = toScoreGroups(CRITERIA, { items: [bySchool], cap: 168 });
    expect(groups.map(({ heading, cap }) => [heading, cap])).toEqual([["Tiêu chí 1", undefined], ["Điểm thưởng", 168]]);
  });

  it("chưa cấu hình mục thưởng thì không có nhóm điểm thưởng", () => {
    expect(toScoreGroups(CRITERIA, { items: [], cap: 168 })).toHaveLength(1);
  });
});

describe("điểm của nhóm thưởng", () => {
  const items = [bySchool, bonus("4", 9), bonus("5", 8), notDeclared];
  const scores = { DT4: "9", DT5: "8" };

  it("chưa chạm trần chung thì giữ nguyên tổng", () => {
    expect(sumGroupScores(groupOf(items, 18), scores)).toBe(17);
  });

  it("đúng bằng trần chung thì được đủ, vượt thì chỉ tính tới trần", () => {
    expect(sumGroupScores(groupOf(items, 17), scores)).toBe(17);
    expect(sumGroupScores(groupOf(items, 16), scores)).toBe(16);
  });

  it("điểm tối đa chỉ gồm mục Liên chi đoàn kê khai, không quá trần chung", () => {
    expect(getGroupMaxPoints(groupOf(items, 168))).toBe(25);
    expect(getGroupMaxPoints(groupOf(items, 20))).toBe(20);
  });

  it("phần Đoàn trường chấm cộng riêng, cũng không quá trần chung", () => {
    expect(getSchoolMaxPoints(groupOf(items, 168))).toBe(10);
    expect(getSchoolMaxPoints(groupOf(items, 9))).toBe(9);
  });
});
