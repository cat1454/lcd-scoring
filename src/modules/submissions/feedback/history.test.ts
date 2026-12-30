import { describe, expect, it } from "vitest";

import { buildHistory, type ReviewedFeedback } from "./history";

const at = (iso: string) => new Date(iso);
const SENT = at("2026-12-18T02:00:00Z");
const RETURNED = at("2026-12-22T02:00:00Z");
const DRAFTED = at("2026-12-24T02:00:00Z");
const DEADLINE = at("2027-03-31T16:59:59.999Z");

const returned = (overrides: Partial<ReviewedFeedback> = {}): ReviewedFeedback => ({
  state: "pending",
  createdAt: RETURNED,
  supplementDeadline: DEADLINE,
  ...overrides,
});

const labels = (...input: Parameters<typeof buildHistory>) => buildHistory(...input).map(({ label }) => label);

describe("buildHistory", () => {
  it("chưa gửi lần nào thì không có bước nào", () => {
    expect(buildHistory([], [])).toEqual([]);
  });

  it("ghi gửi, trả lại, bổ sung một phần và bước gửi lại chưa làm", () => {
    const feedback = [returned(), returned({ state: "supplemented", draftedAt: DRAFTED })];
    expect(buildHistory([SENT], feedback)).toEqual([
      { actor: "lcd", at: SENT, label: "Gửi hồ sơ lên Đoàn trường" },
      { actor: "doan-truong", at: RETURNED, label: "Đoàn trường trả lại 2 điều kiện" },
      { actor: "lcd", at: DRAFTED, label: "Bổ sung 1 / 2 điều kiện" },
      { actor: "lcd", label: "Gửi lại hồ sơ" },
    ]);
  });

  it("gộp các điều kiện trả lại cùng ngày theo giờ Việt Nam, tách khác ngày", () => {
    const feedback = [
      returned({ createdAt: at("2026-12-22T16:30:00Z") }), // 23:30 ngày 22
      returned({ createdAt: at("2026-12-21T17:30:00Z") }), // 00:30 ngày 22
      returned({ createdAt: at("2026-12-22T17:30:00Z") }), // 00:30 ngày 23
    ];
    expect(labels([SENT], feedback)).toEqual([
      "Gửi hồ sơ lên Đoàn trường",
      "Đoàn trường trả lại 2 điều kiện",
      "Đoàn trường trả lại 1 điều kiện",
      "Gửi lại hồ sơ",
    ]);
  });

  it("xếp lần gửi lại theo đúng thời điểm và không còn bước chờ khi đã gửi lại hết", () => {
    const resentAt = at("2026-12-25T02:00:00Z");
    expect(labels([resentAt, SENT], [returned({ state: "resent" })])).toEqual([
      "Gửi hồ sơ lên Đoàn trường",
      "Đoàn trường trả lại 1 điều kiện",
      "Gửi lại hồ sơ",
    ]);
    expect(buildHistory([SENT, resentAt], [returned({ state: "resent" })]).at(-1)?.at).toEqual(resentAt);
  });

  it("phản hồi chỉ để đọc không phải là trả lại", () => {
    const note = returned({ state: "note", supplementDeadline: undefined });
    expect(labels([SENT], [note])).toEqual(["Gửi hồ sơ lên Đoàn trường"]);
  });

  it("mọi điều kiện quá hạn thì không còn bước gửi lại", () => {
    expect(labels([SENT], [returned({ state: "overdue" })])).toEqual([
      "Gửi hồ sơ lên Đoàn trường",
      "Đoàn trường trả lại 1 điều kiện",
    ]);
  });
});

describe("thứ tự các bước", () => {
  it("bổ sung trước lần trả lại sau thì đứng trước theo ngày", () => {
    const feedback = [
      returned({ state: "supplemented", draftedAt: DRAFTED }),
      returned({ createdAt: at("2026-12-26T02:00:00Z") }),
    ];
    expect(labels([SENT], feedback)).toEqual([
      "Gửi hồ sơ lên Đoàn trường",
      "Đoàn trường trả lại 1 điều kiện",
      "Bổ sung 1 / 2 điều kiện",
      "Đoàn trường trả lại 1 điều kiện",
      "Gửi lại hồ sơ",
    ]);
  });
});
