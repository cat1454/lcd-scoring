import { describe, expect, it } from "vitest";

import {
  checkConditionSubmission,
  checkWithdrawal,
  getDossierStatus,
  type ConditionReview,
  type SubmittableCondition,
} from "./dossier-status";

const DEADLINE = new Date("2027-08-07T16:59:59.999Z");
const BEFORE = new Date("2027-08-01T00:00:00Z");
const JUST_AFTER = new Date(DEADLINE.getTime() + 1);

function review(overrides: Partial<ConditionReview> = {}): ConditionReview {
  return { status: "submitted", isSubmittedByUnit: true, hasOfficialScore: false, hasFeedback: false, ...overrides };
}

const MISSING = review({ status: "not_submitted", isSubmittedByUnit: false });
const SCORED = review({ status: "scored", hasOfficialScore: true });
const RETURNED = review({ status: "needs_supplement", hasFeedback: true });
/** Đoàn trường tự chấm, đã nhập điểm từ phần mềm khác. */
const SCHOOL_SCORED = review({ status: "scored", isSubmittedByUnit: false, hasOfficialScore: true });

describe("getDossierStatus", () => {
  const statusOf = (...conditions: ConditionReview[]) => getDossierStatus({ isSubmitted: true, conditions });

  it("là Chưa gửi khi chưa gửi lần nào hoặc đã rút", () => {
    expect(getDossierStatus({ isSubmitted: false, conditions: [MISSING] })).toBe("not_submitted");
  });

  it("vẫn là Chưa gửi khi Đoàn trường đã nhập xong điểm tự chấm", () => {
    expect(getDossierStatus({ isSubmitted: false, conditions: [SCHOOL_SCORED] })).toBe("not_submitted");
  });

  it("là Đã gửi khi Đoàn trường chưa lưu gì", () => {
    expect(statusOf(review(), MISSING)).toBe("submitted");
  });

  it("là Đã gửi khi gửi mà mọi điều kiện đều thiếu minh chứng", () => {
    expect(statusOf(MISSING, MISSING)).toBe("submitted");
  });

  it("là Cần bổ sung khi còn một điều kiện bị trả lại, dù các điều kiện khác đã chấm", () => {
    expect(statusOf(SCORED, RETURNED, SCORED)).toBe("needs_supplement");
  });

  it("là Đang chấm khi một điều kiện Liên chi đoàn nộp đã có điểm", () => {
    expect(statusOf(SCORED, review())).toBe("reviewing");
  });

  it("là Đang chấm khi một điều kiện Liên chi đoàn nộp đã có phản hồi", () => {
    expect(statusOf(review({ hasFeedback: true }), review())).toBe("reviewing");
  });

  it("vẫn là Đã gửi khi chỉ có điểm Đoàn trường tự nhập", () => {
    expect(statusOf(SCHOOL_SCORED, review())).toBe("submitted");
  });

  it("là Đã chấm khi mọi điều kiện đã có điểm chính thức", () => {
    expect(statusOf(SCORED, SCHOOL_SCORED)).toBe("scored");
  });

  it("chưa là Đã chấm khi điều kiện không nộp chưa được ghi điểm 0", () => {
    expect(statusOf(SCORED, MISSING)).toBe("reviewing");
  });

  it("xét mục thưởng đã nộp như một điều kiện", () => {
    const [unscoredBonus, returnedBonus] = [review(), RETURNED];
    expect(statusOf(SCORED, SCHOOL_SCORED, unscoredBonus)).toBe("reviewing");
    expect(statusOf(SCORED, SCHOOL_SCORED, returnedBonus)).toBe("needs_supplement");
  });

  it("không là Đã chấm khi chưa có điều kiện nào", () => {
    expect(statusOf()).toBe("submitted");
  });
});

describe("checkWithdrawal", () => {
  const dossier = (...conditions: ConditionReview[]) => ({ isSubmitted: true, conditions });

  it("cho rút khi còn hạn nộp và Đoàn trường chưa lưu gì", () => {
    expect(checkWithdrawal(dossier(review(), MISSING), DEADLINE, BEFORE)).toBeUndefined();
  });

  it("cho rút khi chỉ có điểm Đoàn trường tự nhập", () => {
    expect(checkWithdrawal(dossier(review(), SCHOOL_SCORED), DEADLINE, BEFORE)).toBeUndefined();
  });

  it("không cho rút khi chỉ mục thưởng đã nộp có điểm", () => {
    const scoredBonus = SCORED;
    expect(checkWithdrawal(dossier(review(), MISSING, scoredBonus), DEADLINE, BEFORE)).toMatch(/đã chấm hoặc phản hồi/);
  });

  it("cho rút đúng lúc hết hạn, không cho rút sau đó", () => {
    expect(checkWithdrawal(dossier(review()), DEADLINE, DEADLINE)).toBeUndefined();
    expect(checkWithdrawal(dossier(review()), DEADLINE, JUST_AFTER)).toMatch(/hết hạn nộp/);
  });

  it("không cho rút khi chưa gửi", () => {
    expect(checkWithdrawal({ isSubmitted: false, conditions: [] }, DEADLINE, BEFORE)).toMatch(/chưa gửi/);
  });

  it.each([
    ["điểm", SCORED],
    ["phản hồi", review({ hasFeedback: true })],
    ["yêu cầu bổ sung", RETURNED],
  ])("không cho rút khi điều kiện đã nộp có %s", (_name, reviewed) => {
    expect(checkWithdrawal(dossier(review(), reviewed), DEADLINE, BEFORE)).toMatch(/đã chấm hoặc phản hồi/);
  });
});

describe("checkConditionSubmission", () => {
  const SUPPLEMENT_DEADLINE = new Date("2027-08-20T16:59:59.999Z");
  const returned: SubmittableCondition = {
    status: "needs_supplement",
    isComplete: true,
    supplementDeadline: SUPPLEMENT_DEADLINE,
  };

  it("cho nộp điều kiện đã kê khai đủ tới đúng lúc hết hạn", () => {
    expect(checkConditionSubmission({ status: "not_submitted", isComplete: true }, DEADLINE, DEADLINE)).toBeUndefined();
  });

  it("không cho nộp sau hạn nộp", () => {
    const result = checkConditionSubmission({ status: "not_submitted", isComplete: true }, DEADLINE, JUST_AFTER);
    expect(result).toMatch(/hết hạn nộp/);
  });

  it("không cho nộp điều kiện chưa kê khai đủ", () => {
    const result = checkConditionSubmission({ status: "not_submitted", isComplete: false }, DEADLINE, BEFORE);
    expect(result).toMatch(/chưa kê khai đủ/);
  });

  it("cho nộp lại điều kiện bị trả lại theo hạn bổ sung, dù đã qua hạn nộp", () => {
    expect(checkConditionSubmission(returned, DEADLINE, SUPPLEMENT_DEADLINE)).toBeUndefined();
  });

  it("không cho nộp lại sau hạn bổ sung, dù còn hạn nộp", () => {
    const early: SubmittableCondition = { ...returned, supplementDeadline: BEFORE };
    expect(checkConditionSubmission(early, DEADLINE, new Date(BEFORE.getTime() + 1))).toMatch(/hết hạn bổ sung/);
  });

  it("không cho nộp lại điều kiện chưa kê khai đủ", () => {
    expect(checkConditionSubmission({ ...returned, isComplete: false }, DEADLINE, BEFORE)).toMatch(/chưa kê khai đủ/);
  });

  it.each([
    ["awaiting_score", /Đoàn trường tự chấm/],
    ["submitted", /đã nộp/],
    ["scored", /đã chấm/],
    ["approved", /đã chấm/],
    ["locked", /đã chấm/],
  ] as const)("không cho nộp điều kiện đang ở trạng thái %s", (status, reason) => {
    expect(checkConditionSubmission({ status, isComplete: true }, DEADLINE, BEFORE)).toMatch(reason);
  });
});
