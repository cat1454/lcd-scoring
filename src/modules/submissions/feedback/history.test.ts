import { describe, expect, it } from "vitest";

import type { Condition, DossierSending, Feedback } from "../types";
import { buildHistory } from "./history";
import { createFeedback, createNote, createReturn, DRAFTED, OVERDUE } from "./test-data";

const at = (iso: string) => new Date(iso);
const FIRST: DossierSending = { round: 1, submittedAt: at("2026-12-18T02:00:00Z") };
const SECOND: DossierSending = { round: 2, submittedAt: at("2026-12-22T05:00:00Z") };
const SENT_LABEL = "Gửi hồ sơ lần 1";

/** Mỗi lần gọi là một mục khác nhau. */
let itemCount = 0;
const returned = (feedbacks: Feedback[], condition: Partial<Condition> = {}, sentAt = FIRST.submittedAt) =>
  createFeedback({ code: `TC1.ND1.${(itemCount += 1)}`, ...condition }, { feedbacks, sentAt });

const labels = (...input: Parameters<typeof buildHistory>) => buildHistory(...input).map(({ label }) => label);

describe("buildHistory", () => {
  it("chưa gửi lần nào thì không có bước nào", () => {
    expect(buildHistory([], [])).toEqual([]);
  });

  it("ghi gửi, trả lại, bổ sung một phần và bước gửi lại chưa làm", () => {
    const { createdAt } = createReturn();
    expect(buildHistory([FIRST], [returned([createReturn()]), returned([createReturn()], DRAFTED)])).toEqual([
      { actor: "lcd", at: FIRST.submittedAt, label: SENT_LABEL },
      { actor: "doan-truong", at: createdAt, label: "Đoàn trường trả lại 2 mục" },
      { actor: "lcd", at: DRAFTED.draftedAt, label: "Bổ sung 1 / 2 mục" },
      { actor: "lcd", label: "Gửi lại hồ sơ" },
    ]);
  });

  it("có cả lần đã rút", () => {
    const withdrawn = { ...FIRST, withdrawnAt: at("2026-12-19T02:00:00Z") };
    expect(buildHistory([withdrawn, SECOND], [])).toEqual([
      { actor: "lcd", at: FIRST.submittedAt, label: SENT_LABEL },
      { actor: "lcd", at: withdrawn.withdrawnAt, label: "Rút hồ sơ" },
      { actor: "lcd", at: SECOND.submittedAt, label: "Gửi hồ sơ lần 2" },
    ]);
  });

  it("rút nhiều lần gửi cùng lúc là một bước", () => {
    const withdrawnAt = at("2027-01-20T02:00:00Z");
    expect(labels([{ ...FIRST, withdrawnAt }, { ...SECOND, withdrawnAt }], [])).toEqual([
      SENT_LABEL, "Gửi hồ sơ lần 2", "Rút hồ sơ",
    ]);
  });

  it("phản hồi chỉ để đọc không phải là trả lại", () => {
    expect(labels([FIRST], [returned([createNote("2026-12-22T02:00:00Z")], { status: "submitted" })])).toEqual([SENT_LABEL]);
  });

  it("mọi mục quá hạn thì không còn bước gửi lại", () => {
    expect(labels([FIRST], [returned([createReturn()], OVERDUE)])).toEqual([SENT_LABEL, "Đoàn trường trả lại 1 mục"]);
  });
});

describe("các lần trả lại", () => {
  it("gộp các mục trả lại cùng ngày theo giờ Việt Nam, tách khác ngày", () => {
    const items = [
      returned([createReturn("2026-12-22T16:30:00Z")]), // 23:30 ngày 22
      returned([createReturn("2026-12-21T17:30:00Z")]), // 00:30 ngày 22
      returned([createReturn("2026-12-22T17:30:00Z")]), // 00:30 ngày 23
    ];
    expect(labels([FIRST], items)).toEqual([
      SENT_LABEL, "Đoàn trường trả lại 2 mục", "Đoàn trường trả lại 1 mục", "Gửi lại hồ sơ",
    ]);
  });

  it("một mục bị trả lại hai lần thì hiện đủ cả hai, kể cả cùng ngày khi ở giữa đã gửi lại", () => {
    const item = returned([createReturn("2026-12-22T02:00:00Z"), createReturn("2026-12-22T08:00:00Z")], {}, SECOND.submittedAt);
    expect(labels([FIRST, SECOND], [item])).toEqual([
      SENT_LABEL, "Đoàn trường trả lại 1 mục", "Gửi hồ sơ lần 2", "Đoàn trường trả lại 1 mục", "Gửi lại hồ sơ",
    ]);
  });

  it("gia hạn trong ngày khi chưa gửi lại thì không đếm mục đó hai lần", () => {
    const item = returned([createReturn("2026-12-22T02:00:00Z"), createReturn("2026-12-22T08:00:00Z")]);
    expect(labels([FIRST], [item])).toEqual([SENT_LABEL, "Đoàn trường trả lại 1 mục", "Gửi lại hồ sơ"]);
  });
});
