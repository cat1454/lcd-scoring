import { describe, expect, it } from "vitest";

import { getActivityWarnings, getSharedActivity, listActivityUsages } from "./activity-warnings";
import type { Condition } from "./types";

const PERIOD = { startsOn: "2026-09-01", endsOn: "2027-07-31" };
const RUN = { id: "a1", name: "Giải chạy", heldOn: "2026-11-15" };

function condition(number: string, overrides: Partial<Condition> = {}): Condition {
  return {
    code: `TC1.ND${number}`,
    number,
    title: "Điều kiện mẫu",
    maxPoints: 3,
    kind: "condition",
    requiresDeclaration: true,
    requiredEvidence: ["fanpage_link"],
    countsActivityOnce: true,
    status: "not_submitted",
    entry: { links: [], activities: [] },
    ...overrides,
  };
}

function usagesFor(current: Condition, others: Condition[]) {
  return listActivityUsages([current, ...others], current.code);
}

const withRun = (number: string, overrides: Partial<Condition> = {}) =>
  condition(number, { entry: { links: [], activities: [RUN] }, ...overrides });

describe("cảnh báo một hoạt động gắn hai điều kiện", () => {
  const current = condition("3.1");
  const usages = usagesFor(current, [withRun("11.1"), withRun("11.2")]);

  it("nêu rõ hoạt động đang gắn ở những điều kiện nào", () => {
    const [warning, ...rest] = getActivityWarnings(current, RUN, usages, PERIOD);
    expect(warning).toContain("điều kiện 11.1, điều kiện 11.2");
    expect(rest).toEqual([]);
  });

  it("nhập lại cùng tên và cùng ngày cũng tính là một hoạt động", () => {
    const retyped = { id: "new-1", name: " giải  CHẠY", heldOn: RUN.heldOn };
    expect(getActivityWarnings(current, retyped, usages, PERIOD)).toHaveLength(1);
    expect(getActivityWarnings(current, { ...retyped, heldOn: "2026-11-16" }, usages, PERIOD)).toEqual([]);
  });

  it("cùng tên nhưng gõ bằng hai kiểu mã tiếng Việt vẫn là một hoạt động", () => {
    const decomposed = { id: "new-1", name: RUN.name.normalize("NFD"), heldOn: RUN.heldOn };
    expect(decomposed.name).not.toBe(RUN.name.normalize("NFC"));
    expect(getActivityWarnings(current, decomposed, usages, PERIOD)).toHaveLength(1);
  });

  it("mục thưởng tổ chức hoạt động cũng bị tính trùng với điều kiện, cảnh báo ở cả hai phía", () => {
    const innovation = withRun("2", { code: "DT2", kind: "bonus" });
    expect(getActivityWarnings(current, RUN, usagesFor(current, [innovation]), PERIOD)).toEqual([
      expect.stringContaining("mục thưởng 2"),
    ]);
    expect(getActivityWarnings(innovation, RUN, usagesFor(innovation, [withRun("3.1")]), PERIOD)).toEqual([
      expect.stringContaining("điều kiện 3.1"),
    ]);
  });

  it("mục thưởng ghi nhận kết quả thì không cảnh báo", () => {
    const award = withRun("7", { code: "DT7", kind: "bonus", countsActivityOnce: false });
    expect(getActivityWarnings(award, RUN, usagesFor(award, [withRun("3.1")]), PERIOD)).toEqual([]);
  });

  it("không so với chính điều kiện đang mở", () => {
    const self = withRun("3.1");
    expect(getActivityWarnings(self, RUN, usagesFor(self, []), PERIOD)).toEqual([]);
  });

  it("dòng chưa nhập gì thì không cảnh báo", () => {
    const blank = { id: "new-1", name: "", heldOn: "" };
    const blankElsewhere = condition("9.1", { entry: { links: [], activities: [{ ...blank, id: "a9" }] } });
    expect(getActivityWarnings(current, blank, usagesFor(current, [blankElsewhere]), PERIOD)).toEqual([]);
  });

  it("mục được tính độc lập thì không cảnh báo ở cả hai phía", () => {
    const independent = condition("14.6", { countsActivityOnce: false });
    expect(getActivityWarnings(independent, RUN, usagesFor(independent, [withRun("3.1")]), PERIOD)).toEqual([]);
    const usedByIndependent = usagesFor(current, [withRun("14.6", { countsActivityOnce: false })]);
    expect(getActivityWarnings(current, RUN, usedByIndependent, PERIOD)).toEqual([]);
  });
});

describe("getSharedActivity", () => {
  const current = condition("3.1");
  const posted = { ...RUN, postUrl: "https://www.facebook.com/lcd/posts/1" };

  it("nêu mọi điều kiện đang dùng chung, kể cả mục được tính độc lập", () => {
    const usages = usagesFor(current, [withRun("11.1"), withRun("14.6", { countsActivityOnce: false })]);
    expect(getSharedActivity(RUN.id, usages)).toEqual({ itemLabels: ["điều kiện 11.1", "điều kiện 14.6"], hasPost: false });
  });

  it("cho biết hoạt động gốc đã có link bài đăng", () => {
    const usages = usagesFor(current, [condition("11.2", { entry: { links: [], activities: [posted] } })]);
    expect(getSharedActivity(RUN.id, usages)?.hasPost).toBe(true);
  });

  it("hoạt động khai mới ở điều kiện này thì không phải dùng chung", () => {
    expect(getSharedActivity("new-1", usagesFor(current, [withRun("11.1")]))).toBeUndefined();
  });
});

describe("cảnh báo ngày tổ chức", () => {
  const onDay = (current: Condition, heldOn: string) =>
    getActivityWarnings(current, { ...RUN, heldOn }, [], PERIOD);

  it("ngày đầu và ngày cuối kỳ vẫn được tính, ra ngoài một ngày thì cảnh báo", () => {
    const current = condition("3.1");
    for (const day of [PERIOD.startsOn, PERIOD.endsOn]) expect(onDay(current, day)).toEqual([]);
    for (const day of ["2026-08-31", "2027-08-01"]) {
      expect(onDay(current, day)).toEqual([expect.stringContaining("01/09/2026 đến 31/07/2027")]);
    }
  });

  it("điều kiện có khung ngày riêng thì xét theo khung đó", () => {
    const current = condition("3.2", { activityStartsOn: "2027-07-20", activityEndsOn: "2027-07-27" });
    expect(onDay(current, "2027-07-20")).toEqual([]);
    expect(onDay(current, "2027-07-27")).toEqual([]);
    expect(onDay(current, "2027-07-28")).toEqual([expect.stringContaining("20/07/2027 đến 27/07/2027")]);
  });
});
