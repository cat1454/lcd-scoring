import { describe, expect, it } from "vitest";

import {
  type ActivityDraft,
  createBlankActivity,
  type DeclarationDraft,
  getDeclarationFields,
  parseDeclaration,
  toEntry,
  validateDeclaration,
} from "./declaration";
import type { Condition } from "./types";

const PLAN = { evidenceNames: ["approved_plan"], url: "https://drive.google.com/plan" };
const POST_URL = "https://www.facebook.com/lcd/posts/1";
const BLANK: ActivityDraft = { id: "new-0", name: "", heldOn: "", postUrl: "" };
const RUN: ActivityDraft = { id: "a1", name: "Giải chạy", heldOn: "2026-11-15", postUrl: POST_URL };

const EVENT: Condition = {
  code: "TC1.ND3.3",
  number: "3.3",
  title: "Điều kiện mẫu",
  maxPoints: 3,
  kind: "condition",
  requiresDeclaration: true,
  requiredEvidence: ["approved_plan", "summary_report", "fanpage_link"],
  countsActivityOnce: true,
  status: "not_submitted",
  entry: { links: [], activities: [] },
};
const POSTS_ONLY: Condition = { ...EVENT, requiredEvidence: ["fanpage_link"] };
const POST_OR_PHOTO: Condition = { ...EVENT, requiredEvidence: ["approved_plan", "link_or_photo"] };
const FILES_ONLY: Condition = { ...EVENT, requiredEvidence: ["confirmed_member_list"] };
const ACTIVITY_LIST: Condition = { ...EVENT, requiredEvidence: [] };
const WITH_MODES: Condition = {
  ...EVENT,
  requiredEvidence: [],
  modes: { self_organized: { evidence: EVENT.requiredEvidence }, participation: { evidence: [] } },
};

const draft = (changes: Partial<DeclarationDraft> = {}): DeclarationDraft => ({
  activities: [],
  links: [],
  ...changes,
});

describe("createBlankActivity", () => {
  it("mã dòng mới không trùng dòng đang có, kể cả khi vừa xóa dòng ở giữa", () => {
    const first = createBlankActivity([]);
    const second = createBlankActivity([first]);
    const third = createBlankActivity([first, second]);
    expect(new Set([first.id, second.id, third.id]).size).toBe(3);
    expect([first.id, third.id]).not.toContain(createBlankActivity([first, third]).id);
  });

  it("bỏ qua mã của hoạt động đã khai từ trước", () => {
    expect(createBlankActivity([RUN])).toEqual(createBlankActivity([]));
  });
});

describe("getDeclarationFields", () => {
  it("tách link fanpage khỏi các loại nộp bằng link Drive", () => {
    expect(getDeclarationFields(EVENT, undefined)).toEqual({
      needsActivity: true,
      showsPostLink: true,
      acceptsPostOrPhoto: false,
      driveEvidence: ["approved_plan", "summary_report"],
    });
    expect(getDeclarationFields(POSTS_ONLY, undefined)?.driveEvidence).toEqual([]);
    expect(getDeclarationFields(FILES_ONLY, undefined)?.needsActivity).toBe(false);
  });

  it("điều kiện chỉ khai danh sách hoạt động thì không hỏi link nào", () => {
    expect(getDeclarationFields(ACTIVITY_LIST, undefined)).toEqual({
      needsActivity: true,
      showsPostLink: false,
      acceptsPostOrPhoto: false,
      driveEvidence: [],
    });
  });

  it("link bài đăng hoặc hình ảnh thì hỏi cả hai chỗ, không bắt buộc có hoạt động", () => {
    expect(getDeclarationFields(POST_OR_PHOTO, undefined)).toEqual({
      needsActivity: false,
      showsPostLink: true,
      acceptsPostOrPhoto: true,
      driveEvidence: ["approved_plan", "link_or_photo"],
    });
  });

  it("chưa chọn hình thức, hoặc hình thức không cần minh chứng, thì không hỏi gì thêm", () => {
    expect(getDeclarationFields(WITH_MODES, undefined)).toBeNull();
    expect(getDeclarationFields(WITH_MODES, "participation")).toBeNull();
    expect(getDeclarationFields(WITH_MODES, "self_organized")).toEqual(getDeclarationFields(EVENT, undefined));
  });
});

describe("validateDeclaration", () => {
  it("còn thiếu minh chứng thì vẫn lưu được", () => {
    expect(validateDeclaration(EVENT, draft())).toEqual({});
    expect(validateDeclaration(EVENT, draft({ links: [PLAN], activities: [{ ...RUN, postUrl: "" }] }))).toEqual({});
  });

  it("bắt buộc chọn hình thức có trong cấu hình", () => {
    for (const participationMode of [undefined, "removed_mode", "toString"]) {
      expect(Object.keys(validateDeclaration(WITH_MODES, draft({ participationMode })))).toEqual(["participationMode"]);
    }
  });

  it("hình thức không cần minh chứng thì bỏ qua phần đang bị ẩn", () => {
    const hidden = draft({ participationMode: "participation", activities: [{ ...RUN, heldOn: "" }] });
    expect(validateDeclaration(WITH_MODES, hidden)).toEqual({});
  });

  it("báo lỗi ở đúng dòng, bỏ qua dòng trống", () => {
    const activities = [
      BLANK,
      { ...RUN, name: "  " },
      { ...RUN, id: "a2", heldOn: "" },
      { ...BLANK, id: "new-1", postUrl: "facebook.com" },
    ];
    expect(Object.keys(validateDeclaration(EVENT, draft({ activities })))).toEqual([
      "activities.1.name",
      "activities.2.heldOn",
      "activities.3.name",
      "activities.3.heldOn",
      "activities.3.postUrl",
    ]);
  });

  it.each(["2026-02-30", "15/11/2026", "2026-13-01"])("từ chối ngày không có thật: %s", (heldOn) => {
    expect(validateDeclaration(EVENT, draft({ activities: [{ ...RUN, heldOn }] }))).toHaveProperty([
      "activities.0.heldOn",
    ]);
  });

  it("không nhận một hoạt động hai lần trong cùng điều kiện", () => {
    const again = { ...RUN, id: "a2", name: " giải  CHẠY " };
    expect(validateDeclaration(ACTIVITY_LIST, draft({ activities: [RUN, again] }))).toEqual({
      "activities.1.name": expect.stringMatching(/đã có/),
    });
    const otherDay = { ...again, heldOn: "2026-11-16" };
    expect(validateDeclaration(ACTIVITY_LIST, draft({ activities: [RUN, otherDay] }))).toEqual({});
  });

  it("kiểm tra lại từng link Drive, kể cả link trùng", () => {
    const links = [PLAN, { ...PLAN, url: "https://evil.com/plan" }, PLAN];
    expect(Object.keys(validateDeclaration(EVENT, draft({ links })))).toEqual(["links.1", "links.2"]);
  });
});

describe("toEntry", () => {
  it("bỏ dòng trống, cắt khoảng trắng", () => {
    const entry = toEntry(EVENT, draft({ activities: [BLANK, { ...RUN, name: " Giải chạy " }], links: [PLAN] }));
    expect(entry.activities).toEqual([{ id: "a1", name: "Giải chạy", heldOn: "2026-11-15", postUrl: POST_URL }]);
    expect(entry.links).toEqual([PLAN]);
  });

  it("phần còn lỗi không được tính là đã kê khai", () => {
    const activities = [{ ...RUN, postUrl: "facebook" }, { ...RUN, id: "a2", heldOn: "" }];
    const entry = toEntry(EVENT, draft({ activities, links: [{ ...PLAN, url: "https://evil.com" }] }));
    expect(entry.activities).toEqual([{ id: "a1", name: "Giải chạy", heldOn: "2026-11-15" }]);
    expect(entry.links).toEqual([]);
  });

  it("chỉ giữ loại minh chứng điều kiện yêu cầu", () => {
    const links = [{ ...PLAN, evidenceNames: ["approved_plan", "fanpage_link", "la"] }];
    expect(toEntry(EVENT, draft({ links })).links).toEqual([PLAN]);
  });

  it("hình thức không cần minh chứng thì không mang theo hoạt động và link", () => {
    const full = draft({ participationMode: "participation", activities: [RUN], links: [PLAN] });
    expect(toEntry(WITH_MODES, full)).toEqual({ participationMode: "participation", activities: [], links: [] });
  });
});

describe("parseDeclaration", () => {
  it("nhận đúng dạng và bỏ trường lạ", () => {
    const valid = draft({ participationMode: "self_organized", activities: [RUN], links: [PLAN] });
    expect(parseDeclaration({ ...valid, unitId: "khac" })).toEqual(valid);
    expect(parseDeclaration(draft())).toEqual(draft());
  });

  it.each([
    ["null", null],
    ["thiếu danh sách", {}],
    ["hình thức không phải chữ", { ...draft(), participationMode: 1 }],
    ["hoạt động thiếu ô", { ...draft(), activities: [{ id: "a1", name: "x" }] }],
    ["link không phải chữ", { ...draft(), links: [{ evidenceNames: [], url: 1 }] }],
    ["loại minh chứng không phải danh sách", { ...draft(), links: [{ evidenceNames: "approved_plan", url: "" }] }],
  ])("từ chối %s", (_case, input) => {
    expect(parseDeclaration(input)).toBeNull();
  });
});
