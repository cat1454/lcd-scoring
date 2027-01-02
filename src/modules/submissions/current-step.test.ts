import { describe, expect, it } from "vitest";

import { ALL_STEPS_DONE, getCurrentStep } from "./current-step";

const PARTIAL = { completed: 30, total: 31 };
const FULL = { completed: 31, total: 31 };

describe("getCurrentStep", () => {
  it.each([
    ["chưa gửi, còn điều kiện chưa kê khai đủ", "not_submitted", PARTIAL, 2],
    ["chưa gửi, đã kê khai đủ mọi điều kiện", "not_submitted", FULL, 3],
    ["cần bổ sung thì sửa rồi gửi lại, dù kê khai đủ hay chưa", "needs_supplement", PARTIAL, 3],
    ["đã gửi, kể cả khi còn điều kiện thiếu", "submitted", PARTIAL, 4],
    ["đang chấm", "reviewing", FULL, 4],
    ["đã chấm, chờ công bố", "scored", FULL, 5],
  ] as const)("%s", (_case, status, progress, expected) => {
    expect(getCurrentStep({ status, progress, isPublished: false })).toBe(expected);
  });

  it("chưa chốt bộ tiêu chí thì Đoàn trường còn ở bước 1", () => {
    expect(getCurrentStep(null)).toBe(1);
  });

  it.each(["scored", "not_submitted"] as const)("đã công bố thì cả 5 bước đã xong, hồ sơ %s", (status) => {
    expect(getCurrentStep({ status, progress: PARTIAL, isPublished: true })).toBe(ALL_STEPS_DONE);
  });
});
