import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { RESULTS_PUBLISHED } from "../dossier-status";
import type { ScoreGroup } from "../score-groups";
import type { Condition, EvidenceLink } from "../types";
import { ConditionScoreRow } from "./condition-score-row";
import { ScoreSummary } from "./score-summary";

const PLAN: EvidenceLink = { evidenceNames: ["approved_plan"], url: "https://drive.google.com/plan" };
const REPORT: EvidenceLink = { evidenceNames: ["summary_report"], url: "https://drive.google.com/report" };

function bonus(links: EvidenceLink[], overrides: Partial<Condition> = {}): Condition {
  return {
    code: "DT2",
    kind: "bonus",
    number: "2",
    title: "Mục thưởng mẫu",
    maxPoints: 21,
    requiresDeclaration: true,
    requiredEvidence: ["approved_plan", "summary_report"],
    countsActivityOnce: true,
    status: "not_submitted",
    entry: { links, activities: [] },
    ...overrides,
  };
}

describe("dòng nhập điểm", () => {
  const render = (condition: Condition) =>
    renderToStaticMarkup(createElement(ConditionScoreRow, { condition, score: "", onScoreChange: () => {} }));

  it("mục thưởng đủ minh chứng vẫn mở lại được để sửa", () => {
    const html = render(bonus([PLAN, REPORT]));
    expect(html).toContain('href="/lcd/ke-khai?dieu-kien=DT2"');
    expect(html).toContain("Sửa");
  });

  it("mục thưởng khai dở thì báo thiếu, chưa khai thì không", () => {
    expect(render(bonus([PLAN]))).toContain("Chưa đủ minh chứng nên tính 0 điểm.");
    expect(render(bonus([]))).toContain("Có thành tích thì kê khai để tính điểm.");
  });

  it("mục đã nộp thì khóa ô điểm, hiện điểm đã gửi và vẫn mở xem được", () => {
    const html = render(bonus([PLAN, REPORT], { status: "submitted", submittedScore: 7, closedReason: "Mục này đã nộp rồi." }));
    expect(html).toContain("Đã nộp");
    expect(html).toMatch(/>7<\/span> \/ 21/);
    expect(html).toContain("Xem");
    expect(html).not.toContain("<input");
  });

  it("mục hết hạn mà chưa nộp thì báo lý do, tính 0 điểm", () => {
    const html = render(bonus([PLAN, REPORT], { closedReason: "Đã hết hạn nộp hồ sơ." }));
    expect(html).toContain("Đã hết hạn nộp hồ sơ.");
    expect(html).toMatch(/>0<\/span> \/ 21/);
    expect(html).not.toContain("<input");
  });

  it("mục Đoàn trường tự nhập thì không có đường dẫn kê khai", () => {
    expect(render(bonus([], { requiresDeclaration: false, requiredEvidence: [] }))).not.toContain("/lcd/ke-khai");
  });
});

describe("khung tổng", () => {
  const render = (items: Condition[], isSubmitted = false, blockedReason?: string, isPublished = false) => {
    const groups: ScoreGroup[] = [{ code: "DT", heading: "Điểm thưởng", items, cap: 168 }];
    const noop = () => {};
    return renderToStaticMarkup(
      createElement(ScoreSummary, {
        status: isSubmitted ? "submitted" : "not_submitted", isPastDeadline: false, isPublished, groups, scores: {}, invalidCount: 0, showsErrors: false, boardConfirmed: false,
        withdrawal: isSubmitted ? { round: 1, blockedReason } : undefined, submissionDeadline: new Date("2027-08-07T16:59:59Z"),
        isPending: false, onConfirmChange: noop, onSave: noop, onSubmit: noop, onWithdraw: noop,
      }),
    );
  };

  it("nhắc số mục thưởng khai dở, bỏ qua mục chưa khai", () => {
    expect(render([bonus([PLAN]), bonus([], { code: "DT5" })])).toContain("1 mục thưởng kê khai chưa đủ minh chứng");
    expect(render([bonus([PLAN, REPORT]), bonus([], { code: "DT5" })])).not.toContain("kê khai chưa đủ minh chứng");
  });

  it("hiện nhãn hồ sơ; không còn gì để gửi thì thay nút bằng lý do", () => {
    const sent = bonus([PLAN, REPORT], { status: "submitted", submittedScore: 7, closedReason: "Mục này đã nộp rồi." });
    expect(render([sent], true)).toContain("Đã gửi");
    expect(render([sent], true)).toMatch(/không có mục nào mới/);
    expect(render([sent], true)).not.toContain("Gửi lên Đoàn trường");
    expect(render([sent, bonus([PLAN, REPORT], { code: "DT5" })], true)).toContain("Gửi lên Đoàn trường");
    expect(render([bonus([])])).toContain("Chưa gửi");
  });

  it("đã gửi thì có nút rút; không rút được thì thay nút bằng lý do; chưa gửi thì không có gì", () => {
    const sent = bonus([PLAN, REPORT], { status: "submitted", submittedScore: 7, closedReason: "Mục này đã nộp rồi." });
    expect(render([sent], true)).toMatch(/<button[^>]*>.*Rút hồ sơ<\/button>/);
    expect(render([sent], true, "Đã hết hạn nộp nên không rút được hồ sơ.")).toContain("không rút được hồ sơ");
    expect(render([sent], true, "Đã hết hạn nộp nên không rút được hồ sơ.")).not.toContain("<button");
    expect(render([bonus([])])).not.toContain("Rút hồ sơ");
  });

  it("đã công bố thì chỉ báo lý do, không mời gửi thêm hay rút, kể cả khi mọi mục đã nộp", () => {
    const sent = bonus([PLAN, REPORT], { status: "locked", submittedScore: 7, closedReason: RESULTS_PUBLISHED });
    for (const items of [[sent], [sent, bonus([], { code: "DT5", closedReason: RESULTS_PUBLISHED })]]) {
      const html = render(items, true, undefined, true);
      expect(html.split(RESULTS_PUBLISHED)).toHaveLength(2);
      expect(html).not.toContain("<button");
      expect(html).not.toContain("gửi tiếp");
    }
  });

  it("có dòng điểm thưởng Đoàn trường chấm, chỉ khi có mục đó", () => {
    const schoolScored = bonus([], { code: "DT1", maxPoints: 59, requiresDeclaration: false });
    expect(render([bonus([]), schoolScored])).toMatch(/Điểm thưởng, Đoàn trường chấm<\/dt><dd[^>]*>tối đa 59</);
    expect(render([bonus([])])).not.toContain("Đoàn trường chấm");
  });
});
