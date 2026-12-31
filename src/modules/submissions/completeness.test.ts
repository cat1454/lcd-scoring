import { describe, expect, it } from "vitest";

import {
  countIncompleteBonus,
  countProgress,
  findCondition,
  findCriterion,
  getDeclarationState,
  isUnclaimedBonus,
  listConditions,
  sumMaxPoints,
} from "./completeness";
import type { Activity, Condition, ConditionEntry, Criterion, EvidenceLink } from "./types";

const PLAN: EvidenceLink = { evidenceNames: ["approved_plan"], url: "https://drive.google.com/plan" };
const REPORT: EvidenceLink = { evidenceNames: ["summary_report"], url: "https://drive.google.com/report" };
const FOLDER: EvidenceLink = {
  evidenceNames: ["approved_plan", "summary_report"],
  url: "https://drive.google.com/folder",
};
const ACTIVITY: Activity = { id: "a1", name: "Ngày hội đọc sách", heldOn: "2026-10-01" };
const POSTED: Activity = { ...ACTIVITY, id: "a2", postUrl: "https://www.facebook.com/post" };

const MODES: Condition["modes"] = {
  participation: { evidence: [] },
  self_organized: { evidence: ["approved_plan", "summary_report", "fanpage_link"] },
};

function condition(overrides: Partial<Condition> = {}, entry: Partial<ConditionEntry> = {}): Condition {
  return {
    code: "TC1.ND1.1",
    number: "1.1",
    title: "Điều kiện mẫu",
    maxPoints: 3,
    kind: "condition",
    requiresDeclaration: true,
    requiredEvidence: ["approved_plan", "summary_report"],
    countsActivityOnce: true,
    status: "not_submitted",
    entry: { links: [], activities: [], ...entry },
    ...overrides,
  };
}

function criterion(code: string, conditions: Condition[]): Criterion {
  return { code, number: 1, title: code, sections: [{ code: `${code}.ND1`, number: 1, title: "", conditions }] };
}

describe("getDeclarationState", () => {
  it("Đoàn trường tự chấm thì không xét minh chứng", () => {
    expect(getDeclarationState(condition({ requiresDeclaration: false, requiredEvidence: [] }))).toEqual({
      status: "school_scored",
    });
  });

  it("chưa nộp gì là chưa có", () => {
    expect(getDeclarationState(condition())).toEqual({ status: "missing" });
  });

  it("đủ mọi loại thì đếm số link, kể cả nhiều link cùng loại", () => {
    expect(getDeclarationState(condition({}, { links: [PLAN, REPORT, REPORT] }))).toEqual({
      status: "complete",
      basis: "links",
      count: 3,
    });
  });

  it("nhiều link nhưng chỉ một loại thì vẫn còn thiếu loại kia", () => {
    expect(getDeclarationState(condition({}, { links: [PLAN, PLAN] }))).toEqual({
      status: "partial",
      missingEvidence: ["summary_report"],
    });
  });

  it("link bài fanpage lấy ở hoạt động", () => {
    const required: Partial<Condition> = { requiredEvidence: ["fanpage_link"] };
    expect(getDeclarationState(condition(required, { activities: [ACTIVITY] }))).toEqual({ status: "missing" });
    expect(getDeclarationState(condition(required, { activities: [ACTIVITY, POSTED] }))).toEqual({
      status: "complete",
      basis: "links",
      count: 1,
    });
  });

  it("chỉ khai danh sách hoạt động thì đủ khi có ít nhất một hoạt động", () => {
    expect(getDeclarationState(condition({ requiredEvidence: [] }))).toEqual({ status: "missing" });
    expect(getDeclarationState(condition({ requiredEvidence: [] }, { activities: [ACTIVITY] }))).toEqual({
      status: "complete",
      basis: "activities",
      count: 1,
    });
  });
});

describe("getDeclarationState với link có nhiều loại minh chứng", () => {
  it("một link thư mục được tính cho mọi loại LCĐ đánh dấu, nhưng chỉ đếm là một link", () => {
    expect(getDeclarationState(condition({}, { links: [FOLDER] }))).toEqual({
      status: "complete",
      basis: "links",
      count: 1,
    });
  });

  it("link chưa đánh dấu loại nào thì chưa tính là minh chứng", () => {
    const unmarked: EvidenceLink = { ...FOLDER, evidenceNames: [] };
    expect(getDeclarationState(condition({}, { links: [unmarked] }))).toEqual({ status: "missing" });
  });
});

describe("getDeclarationState với link bài đăng hoặc hình ảnh", () => {
  const eitherOne: Partial<Condition> = { requiredEvidence: ["approved_plan", "link_or_photo"] };
  const photo: EvidenceLink = { evidenceNames: ["link_or_photo"], url: "https://drive.google.com/photo" };

  it("chỉ có link bài đăng của hoạt động là đủ", () => {
    expect(getDeclarationState(condition(eitherOne, { links: [PLAN], activities: [POSTED] }))).toEqual({
      status: "complete",
      basis: "links",
      count: 2,
    });
  });

  it("chỉ có ảnh trên Drive là đủ", () => {
    expect(getDeclarationState(condition(eitherOne, { links: [PLAN, photo], activities: [ACTIVITY] }))).toEqual({
      status: "complete",
      basis: "links",
      count: 2,
    });
  });

  it("không có cả hai thì còn thiếu", () => {
    expect(getDeclarationState(condition(eitherOne, { links: [PLAN], activities: [ACTIVITY] }))).toEqual({
      status: "partial",
      missingEvidence: ["link_or_photo"],
    });
  });

  it("link bài đăng không thay được minh chứng khác, ảnh trên Drive không thay được link fanpage", () => {
    expect(getDeclarationState(condition(eitherOne, { activities: [POSTED] }))).toEqual({
      status: "partial",
      missingEvidence: ["approved_plan"],
    });
    expect(getDeclarationState(condition({ requiredEvidence: ["fanpage_link"] }, { links: [photo] }))).toEqual({
      status: "missing",
    });
  });
});

describe("getDeclarationState với điều kiện có nhiều hình thức", () => {
  it("chưa chọn hình thức, hoặc hình thức không còn trong cấu hình, là chưa có", () => {
    const withModes: Partial<Condition> = { requiredEvidence: [], modes: MODES };
    expect(getDeclarationState(condition(withModes, { links: [PLAN] }))).toEqual({ status: "missing" });
    for (const participationMode of ["removed_mode", "toString"]) {
      expect(getDeclarationState(condition(withModes, { participationMode }))).toEqual({ status: "missing" });
    }
  });

  it("hình thức không cần minh chứng thì chọn xong là đủ", () => {
    const state = getDeclarationState(
      condition({ requiredEvidence: [], modes: MODES }, { participationMode: "participation" }),
    );
    expect(state).toEqual({ status: "complete", basis: "no_evidence_needed" });
  });

  it("hình thức tự tổ chức thì xét minh chứng của hình thức đó", () => {
    const selfOrganized = { participationMode: "self_organized", links: [PLAN] };
    const withModes: Partial<Condition> = { requiredEvidence: [], modes: MODES };
    expect(getDeclarationState(condition(withModes, selfOrganized))).toEqual({
      status: "partial",
      missingEvidence: ["summary_report", "fanpage_link"],
    });
    expect(
      getDeclarationState(condition(withModes, { ...selfOrganized, links: [PLAN, REPORT], activities: [POSTED] })),
    ).toEqual({ status: "complete", basis: "links", count: 3 });
  });
});

describe("countProgress", () => {
  it("bỏ điều kiện Đoàn trường tự chấm, không tính điều kiện còn thiếu là đủ", () => {
    const conditions = [
      condition({}, { links: [PLAN, REPORT] }),
      condition({}, { links: [PLAN] }),
      condition(),
      condition({ requiresDeclaration: false }),
    ];
    expect(countProgress(conditions)).toEqual({ completed: 1, total: 3 });
  });

  it("danh sách rỗng là 0 / 0", () => {
    expect(countProgress([])).toEqual({ completed: 0, total: 0 });
  });
});

describe("tiêu chí", () => {
  const first = criterion("TC1", [condition(), condition({ maxPoints: 5 })]);
  const second = criterion("TC2", []);

  it("gom điều kiện và cộng điểm từ dữ liệu", () => {
    expect(listConditions(first)).toHaveLength(2);
    expect(sumMaxPoints(listConditions(first))).toBe(8);
    expect(sumMaxPoints(listConditions(second))).toBe(0);
  });

  it("tìm theo mã; mã thiếu, sai hoặc lặp thì về tiêu chí đầu", () => {
    expect(findCriterion([first, second], "TC2")).toBe(second);
    for (const code of [undefined, "", "TC9", ["TC2", "TC1"]]) {
      expect(findCriterion([first, second], code)).toBe(first);
    }
    expect(findCriterion([], "TC1")).toBeUndefined();
  });

  it("tìm điều kiện theo mã, kèm tiêu chí và nội dung chứa nó; mã sai thì không có", () => {
    const target = condition({ code: "TC2.ND1.4" });
    const holder = criterion("TC2", [condition(), target]);
    const located = findCondition([first, holder], "TC2.ND1.4");
    expect(located?.condition).toBe(target);
    expect(located?.criterion).toBe(holder);
    expect(located?.section).toBe(holder.sections[0]);
    for (const code of [undefined, "", "TC9.ND1.1", ["TC2.ND1.4", "TC2.ND1.4"]]) {
      expect(findCondition([first, holder], code)).toBeUndefined();
    }
  });
});

describe("mục thưởng chưa khai và khai dở", () => {
  const bonus = (entry: Partial<ConditionEntry> = {}, overrides: Partial<Condition> = {}) =>
    condition({ kind: "bonus", ...overrides }, entry);
  const unmarkedLink: EvidenceLink = { evidenceNames: [], url: "https://drive.google.com/chua-danh-dau" };

  it("chưa khai gì thì không tính là thiếu", () => {
    expect(isUnclaimedBonus(bonus())).toBe(true);
    expect(countIncompleteBonus([bonus()])).toBe(0);
  });

  it.each([
    ["thiếu một loại minh chứng", { links: [PLAN] }],
    ["chỉ có link chưa đánh dấu loại", { links: [unmarkedLink] }],
    ["chỉ có hoạt động chưa có link bài đăng", { activities: [ACTIVITY] }],
  ])("%s thì là khai dở", (_case, entry) => {
    expect(isUnclaimedBonus(bonus(entry))).toBe(false);
    expect(countIncompleteBonus([bonus(entry), bonus()])).toBe(1);
  });

  it("đủ minh chứng, hoặc do Đoàn trường tự nhập, thì không tính là khai dở", () => {
    const bySchool = bonus({}, { requiresDeclaration: false, requiredEvidence: [] });
    expect(isUnclaimedBonus(bySchool)).toBe(false);
    expect(countIncompleteBonus([bonus({ links: [FOLDER] }), bySchool])).toBe(0);
  });

  it("điều kiện chưa khai vẫn là thiếu", () => {
    expect(isUnclaimedBonus(condition())).toBe(false);
  });
});
