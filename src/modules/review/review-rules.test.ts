import { describe, expect, it } from "vitest";

import { checkReturnForSupplement, checkScoringEligibility, validateOfficialScore } from "./review-rules";
import type {
  OfficialScoreInput,
  ScoringEligibilityEntry,
  SupplementReturnEntry,
  SupplementReturnInput,
} from "./types";

const NOW = new Date("2027-08-10T10:00:00.000Z");
const BEFORE_NOW_1MS = new Date(NOW.getTime() - 1);
const AFTER_NOW_1MS = new Date(NOW.getTime() + 1);
const INVALID_DATE = new Date("invalid");

const SUBMITTED_ENTRY: SupplementReturnEntry = {
  status: "submitted",
  requiresDeclaration: true,
  isSubmittedByUnit: true,
};

describe("checkScoringEligibility", () => {
  it.each<[string, ScoringEligibilityEntry, Date]>([
    ["đã nộp", { status: "submitted" }, NOW],
    ["chờ Đoàn trường chấm", { status: "awaiting_score" }, NOW],
    ["đã chấm tạm", { status: "scored" }, NOW],
    ["đã duyệt", { status: "approved" }, NOW],
    ["quá hạn bổ sung đúng 1ms", { status: "needs_supplement", supplementDeadline: BEFORE_NOW_1MS }, NOW],
  ])("cho chấm hoặc sửa điểm khi %s", (_label, entry, now) => {
    expect(checkScoringEligibility(entry, now)).toBeUndefined();
  });

  it.each<[string, ScoringEligibilityEntry, Date]>([
    ["chưa nộp", { status: "not_submitted" }, NOW],
    ["đã khóa", { status: "locked" }, NOW],
    ["cần bổ sung thiếu hạn", { status: "needs_supplement" }, NOW],
    ["hạn bổ sung là Invalid Date", { status: "needs_supplement", supplementDeadline: INVALID_DATE }, NOW],
    ["đúng mili-giây bằng hạn bổ sung", { status: "needs_supplement", supplementDeadline: NOW }, NOW],
    ["còn hạn bổ sung", { status: "needs_supplement", supplementDeadline: AFTER_NOW_1MS }, NOW],
    ["now là Invalid Date", { status: "submitted" }, INVALID_DATE],
  ])("chặn chấm khi %s", (_label, entry, now) => {
    expect(checkScoringEligibility(entry, now)).toEqual(expect.any(String));
  });
});

describe("validateOfficialScore", () => {
  it.each<[string, OfficialScoreInput]>([
    ["điểm bằng 0", { score: 0, maxPoints: 5, selfScore: 0 }],
    ["điểm bằng điểm tối đa", { score: 5, maxPoints: 5, selfScore: 5 }],
    ["mục trừ để maxPoints = null", { score: 6, maxPoints: null }],
    ["mục Đoàn trường tự chấm không cần lý do", { score: 4, maxPoints: 5, selfScore: null }],
    ["điểm bằng tự chấm không cần lý do", { score: 3, maxPoints: 5, selfScore: 3 }],
    ["điểm cao hơn tự chấm không cần lý do", { score: 5, maxPoints: 5, selfScore: 3 }],
    ["điểm thấp hơn tự chấm có đủ lý do", { score: 2, maxPoints: 5, selfScore: 5, reason: "Thiếu báo cáo tổng kết" }],
    ["cho phép số thập phân không âm", { score: 2.5, maxPoints: 5, selfScore: 2 }],
    ["sửa điểm có lý do khi điểm cao hơn tự chấm", { score: 5, maxPoints: 5, selfScore: 3, reason: "Cập nhật sau rà soát", isEdit: true }],
    ["sửa điểm có lý do khi điểm thấp hơn tự chấm", { score: 2, maxPoints: 5, selfScore: 5, reason: "Điều chỉnh theo minh chứng", isEdit: true }],
    ["sửa điểm có lý do khi selfScore trống", { score: 4, maxPoints: 5, selfScore: null, reason: "Cập nhật lại số liệu", isEdit: true }],
  ])("chấp nhận khi %s", (_label, input) => {
    expect(validateOfficialScore(input)).toBeUndefined();
  });

  it.each<[string, OfficialScoreInput]>([
    ["điểm âm", { score: -1, maxPoints: 5 }],
    ["điểm là NaN", { score: Number.NaN, maxPoints: 5 }],
    ["điểm là Infinity", { score: Number.POSITIVE_INFINITY, maxPoints: 5 }],
    ["điểm vượt trần", { score: 6, maxPoints: 5 }],
    ["điểm tối đa âm", { score: 1, maxPoints: -5 }],
    ["điểm tối đa không hữu hạn", { score: 1, maxPoints: Number.NaN }],
    ["điểm tự chấm âm", { score: 1, maxPoints: 5, selfScore: -1 }],
    ["điểm tự chấm không hữu hạn", { score: 1, maxPoints: 5, selfScore: Number.POSITIVE_INFINITY }],
    ["lưu lần đầu thấp hơn tự chấm thiếu lý do", { score: 2, maxPoints: 5, selfScore: 5 }],
    ["lưu lần đầu thấp hơn tự chấm lý do rỗng", { score: 2, maxPoints: 5, selfScore: 5, reason: "   \n " }],
    ["sửa điểm thiếu lý do dù bằng tự chấm", { score: 3, maxPoints: 5, selfScore: 3, isEdit: true }],
    ["sửa điểm lý do rỗng dù cao hơn tự chấm", { score: 5, maxPoints: 5, selfScore: 3, reason: "   ", isEdit: true }],
    ["sửa điểm thiếu lý do khi selfScore trống", { score: 4, maxPoints: 5, selfScore: null, isEdit: true }],
    ["sửa điểm lý do rỗng khi selfScore trống", { score: 4, maxPoints: 5, reason: "\t\n ", isEdit: true }],
  ])("từ chối khi %s", (_label, input) => {
    expect(validateOfficialScore(input)).toEqual(expect.any(String));
  });
});

describe("checkReturnForSupplement", () => {
  const validInput: SupplementReturnInput = { reason: "Bổ sung kế hoạch đã duyệt", supplementDeadline: AFTER_NOW_1MS };

  it.each<[string, SupplementReturnEntry]>([
    ["trả bổ sung lần đầu từ đã nộp", SUBMITTED_ENTRY],
    ["gia hạn khi hạn bổ sung cũ đã qua", { ...SUBMITTED_ENTRY, status: "needs_supplement", supplementDeadline: BEFORE_NOW_1MS }],
    ["trả bổ sung mục đã chấm tạm do Liên chi đoàn đã nộp", { ...SUBMITTED_ENTRY, status: "scored" }],
    ["trả bổ sung mục đã duyệt do Liên chi đoàn đã nộp", { ...SUBMITTED_ENTRY, status: "approved" }],
  ])("cho trả bổ sung khi %s", (_label, entry) => {
    expect(checkReturnForSupplement(entry, validInput, NOW)).toBeUndefined();
  });

  it.each<[string, SupplementReturnEntry, SupplementReturnInput, Date, string]>([
    ["now là Invalid Date (ưu tiên đầu)", { status: "locked", requiresDeclaration: false, isSubmittedByUnit: false }, validInput, INVALID_DATE, "Thời điểm"],
    ["mục Đoàn trường tự chấm", { status: "submitted", requiresDeclaration: false, isSubmittedByUnit: true }, validInput, NOW, "Đoàn trường tự chấm"],
    ["mục đã chấm nhưng Đoàn trường tự chấm", { status: "scored", requiresDeclaration: false, isSubmittedByUnit: false }, validInput, NOW, "Đoàn trường tự chấm"],
    ["mục chưa nộp", { status: "not_submitted", requiresDeclaration: true, isSubmittedByUnit: false }, validInput, NOW, "chưa nộp"],
    ["mục chờ Đoàn trường chấm", { status: "awaiting_score", requiresDeclaration: true, isSubmittedByUnit: false }, validInput, NOW, "chờ Đoàn trường chấm"],
    ["mục đã khóa", { status: "locked", requiresDeclaration: true, isSubmittedByUnit: false }, validInput, NOW, "đã bị khóa"],
    ["mục đã ghi điểm 0 sau hạn (scored, chưa nộp)", { status: "scored", requiresDeclaration: true, isSubmittedByUnit: false }, { reason: " ", supplementDeadline: INVALID_DATE }, NOW, "chưa từng nộp"],
    ["mục đã ghi điểm 0 và duyệt (approved, chưa nộp)", { status: "approved", requiresDeclaration: true, isSubmittedByUnit: false }, validInput, NOW, "chưa từng nộp"],
    ["thiếu lý do", SUBMITTED_ENTRY, { reason: "   ", supplementDeadline: INVALID_DATE }, NOW, "lý do"],
    ["hạn mới bằng đúng now", SUBMITTED_ENTRY, { ...validInput, supplementDeadline: NOW }, NOW, "Hạn bổ sung"],
    ["hạn mới trước now", SUBMITTED_ENTRY, { ...validInput, supplementDeadline: BEFORE_NOW_1MS }, NOW, "Hạn bổ sung"],
    ["hạn mới là Invalid Date", SUBMITTED_ENTRY, { ...validInput, supplementDeadline: INVALID_DATE }, NOW, "Hạn bổ sung"],
    ["thiếu hạn mới", SUBMITTED_ENTRY, { reason: validInput.reason }, NOW, "Hạn bổ sung"],
  ])("chặn trả bổ sung khi %s", (_label, entry, input, now, expected) => {
    expect(checkReturnForSupplement(entry, input, now)).toContain(expected);
  });
});
