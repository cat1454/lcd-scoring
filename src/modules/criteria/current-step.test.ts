import { describe, expect, it } from "vitest";

import { ALL_STEPS_DONE, getCurrentStep, type PeriodProgress } from "./current-step";

const BASE: PeriodProgress = {
  hasFinalizedCriteria: true,
  isPublished: false,
  hasActiveSubmission: true,
  isReadyToPublish: false,
};

function progress(overrides: Partial<PeriodProgress> = {}): PeriodProgress {
  return { ...BASE, ...overrides };
}

describe("getCurrentStep từng điều kiện", () => {
  it.each([
    ["chưa chốt bộ tiêu chí là bước 1", { hasFinalizedCriteria: false }, 1],
    ["đã công bố là xong cả 5 bước", { isPublished: true }, ALL_STEPS_DONE],
    ["chưa đơn vị nào có lần gửi chưa rút là bước 2", { hasActiveSubmission: false }, 2],
    ["đủ điều kiện công bố là bước 5", { isReadyToPublish: true }, 5],
    ["còn lại là bước 4", {}, 4],
  ] as const)("%s", (_name, overrides, expected) => {
    expect(getCurrentStep(progress(overrides))).toBe(expected);
  });
});

describe("getCurrentStep thứ tự ưu tiên", () => {
  it.each([
    [
      "chưa chốt bộ tiêu chí ưu tiên hơn đã công bố, chưa gửi và đủ điều kiện công bố",
      { hasFinalizedCriteria: false, isPublished: true, hasActiveSubmission: false, isReadyToPublish: true },
      1,
    ],
    [
      "đã công bố ưu tiên hơn chưa đơn vị nào có lần gửi chưa rút",
      { isPublished: true, hasActiveSubmission: false },
      ALL_STEPS_DONE,
    ],
    [
      "đã công bố ưu tiên hơn đủ điều kiện công bố",
      { isPublished: true, isReadyToPublish: true },
      ALL_STEPS_DONE,
    ],
    [
      "chưa đơn vị nào có lần gửi chưa rút ưu tiên hơn đủ điều kiện công bố",
      { hasActiveSubmission: false, isReadyToPublish: true },
      2,
    ],
  ] as const)("%s", (_name, overrides, expected) => {
    expect(getCurrentStep(progress(overrides))).toBe(expected);
  });

  it("không bao giờ trả về bước 3", () => {
    const flags = [false, true];
    for (const hasFinalizedCriteria of flags) {
      for (const isPublished of flags) {
        for (const hasActiveSubmission of flags) {
          for (const isReadyToPublish of flags) {
            expect(getCurrentStep({ hasFinalizedCriteria, isPublished, hasActiveSubmission, isReadyToPublish })).not.toBe(3);
          }
        }
      }
    }
  });
});
