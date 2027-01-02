import { describe, expect, it } from "vitest";

import { getDeclarationVersions } from "./declaration-version";
import {
  checkScore,
  checkScoreDraft,
  checkSelfScoring,
  checkSendable,
  checkUnseenChanges,
  createScoreDraft,
  isScorable,
  keepOpenedScores,
  parseSelfScoring,
  pickChangedScores,
  type ScoreDraft,
  sumScores,
  validateScores,
} from "./self-scoring";
import type { Condition, ConditionEntry } from "./types";

const PLAN_LINK = { url: "https://drive.google.com/file/d/ke-hoach/view", evidenceNames: ["approved_plan"] };

function makeCondition(number: string, changes: Partial<Condition> = {}, entry: Partial<ConditionEntry> = {}): Condition {
  return {
    code: `TC1.ND${number}`,
    number,
    title: `Điều kiện ${number}`,
    maxPoints: 5,
    kind: "condition",
    requiresDeclaration: true,
    requiredEvidence: ["approved_plan"],
    countsActivityOnce: true,
    status: "not_submitted",
    ...changes,
    entry: { links: [PLAN_LINK], activities: [], ...entry },
  };
}

const ready = makeCondition("1.1");
const readyToo = makeCondition("1.2", { maxPoints: 3 });
const noEvidence = makeCondition("1.3", {}, { links: [] });
const partial = makeCondition("1.4", { requiredEvidence: ["approved_plan", "summary_report"] });
const schoolScored = makeCondition("1.5", { requiresDeclaration: false });
const ALL = [ready, readyToo, noEvidence, partial, schoolScored];
const submitted = makeCondition("1.8", { status: "submitted", submittedScore: 4, closedReason: "Mục này đã nộp rồi." }, { selfScore: 4 });
const returned = makeCondition("1.10", { status: "needs_supplement", submittedScore: 2 }, { selfScore: 1 });
const overdue = makeCondition("1.9", { closedReason: "Đã hết hạn nộp hồ sơ." }, { selfScore: 5 });

describe("isScorable", () => {
  it.each([
    ["đủ minh chứng", ready, true],
    ["chưa có minh chứng", noEvidence, false],
    ["mới có một phần minh chứng", partial, false],
    ["Đoàn trường tự chấm", schoolScored, false],
    ["đã nộp", submitted, false],
    ["đã hết hạn nộp", overdue, false],
    ["bị trả lại, gửi lại ở màn Phản hồi", returned, false],
  ])("%s", (_case, condition, expected) => {
    expect(isScorable(condition)).toBe(expected);
  });

  it("hình thức không cần minh chứng thì nhập điểm được", () => {
    const modes = { participation: { evidence: [] } };
    expect(isScorable(makeCondition("1.6", { modes }, { participationMode: "participation", links: [] }))).toBe(true);
  });
});

describe("checkScore", () => {
  it.each(["0", "3", "5", " 5 "])("nhận %j khi điểm tối đa là 5", (text) => {
    expect(checkScore(text, 5)).toBeUndefined();
  });

  it.each(["", "  "])("ô trống %j là chưa nhập, không tự hiểu là 0", (text) => {
    expect(checkScore(text, 5)).toBe("Chưa nhập điểm.");
  });

  it.each(["-1", "2.5", "2,5", "1e1", "abc", "+3", "NaN"])("từ chối %j vì không phải số nguyên từ 0", (text) => {
    expect(checkScore(text, 5)).toBe("Điểm phải là số nguyên từ 0 đến 5.");
  });

  it.each(["6", "50", "999999999999999999999"])("từ chối %j vì vượt trần", (text) => {
    expect(checkScore(text, 5)).toBe("Vượt điểm tối đa là 5.");
  });
});

describe("createScoreDraft", () => {
  it("lấy điểm đã có; điều kiện chưa nhập thì để trống", () => {
    const scored = makeCondition("1.1", {}, { selfScore: 0 });
    expect(createScoreDraft([scored, readyToo])).toEqual({ "TC1.ND1.1": "0", "TC1.ND1.2": "" });
  });

  it("bỏ điều kiện đang khóa, kể cả khi trước đó đã có điểm", () => {
    const lostEvidence = makeCondition("1.3", {}, { links: [], selfScore: 4 });
    expect(createScoreDraft([lostEvidence, partial, schoolScored])).toEqual({});
  });
});

describe("createScoreDraft với điểm đang nhập", () => {
  const saved = makeCondition("1.7", {}, { selfScore: 4 });

  it("điểm đang nhập thay điểm đã lưu, kể cả khi xóa trống", () => {
    expect(createScoreDraft([saved, ready], { "TC1.ND1.7": "" })).toEqual({ "TC1.ND1.7": "", "TC1.ND1.1": "" });
  });

  it("bỏ điểm đang nhập của điều kiện vừa mất minh chứng", () => {
    expect(createScoreDraft([saved, noEvidence], { "TC1.ND1.3": "2" })).toEqual({ "TC1.ND1.7": "4" });
  });
});

describe("pickChangedScores", () => {
  const saved = makeCondition("1.7", {}, { selfScore: 4 });

  it("chỉ lấy ô đã sửa, kể cả ô vừa xóa trống", () => {
    expect(pickChangedScores([saved, ready, readyToo], { "TC1.ND1.1": "2" })).toEqual({ "TC1.ND1.1": "2" });
    expect(pickChangedScores([saved, ready], { "TC1.ND1.7": "" })).toEqual({ "TC1.ND1.7": "" });
  });

  it("bỏ ô sửa rồi trả về như cũ và ô của điều kiện vừa mất minh chứng", () => {
    expect(pickChangedScores([saved, ready, noEvidence], { "TC1.ND1.7": " 4 ", "TC1.ND1.1": " ", "TC1.ND1.3": "2" })).toEqual({});
  });
});

describe("sumScores", () => {
  it("chỉ cộng điểm hợp lệ của điều kiện nhập được", () => {
    const scores = { "TC1.ND1.1": "4", "TC1.ND1.2": "3", "TC1.ND1.3": "5", "TC1.ND1.4": "5", "TC1.ND1.5": "5" };
    expect(sumScores(ALL, scores)).toBe(7);
  });

  it("mục đã nộp tính theo điểm đã gửi, mục hết hạn mà chưa nộp tính 0", () => {
    expect(sumScores([ready, submitted, overdue], { "TC1.ND1.1": "1", "TC1.ND1.8": "0", "TC1.ND1.9": "5" })).toBe(5);
  });

  it("ô trống và điểm vượt trần không được cộng", () => {
    expect(sumScores(ALL, { "TC1.ND1.1": "6", "TC1.ND1.2": "" })).toBe(0);
  });
});

describe("validateScores", () => {
  it("báo lỗi theo mã điều kiện, không xét điều kiện đang khóa", () => {
    expect(validateScores(ALL, { "TC1.ND1.1": "6" })).toEqual({
      "TC1.ND1.1": "Vượt điểm tối đa là 5.",
      "TC1.ND1.2": "Chưa nhập điểm.",
    });
  });
});

describe("checkSelfScoring", () => {
  const scores = { "TC1.ND1.1": "5", "TC1.ND1.2": "0" };

  it("còn điều kiện thiếu minh chứng vẫn gửi được", () => {
    expect(checkSelfScoring(ALL, { scores, boardConfirmed: true })).toBeUndefined();
  });

  it("chưa xác nhận Ban Chấp hành đã họp xét thì không gửi được", () => {
    expect(checkSelfScoring(ALL, { scores, boardConfirmed: false })).toMatch(/xác nhận Ban Chấp hành/);
  });

  it("nêu số điều kiện có điểm sai", () => {
    const input = { scores: { ...scores, "TC1.ND1.2": "4" }, boardConfirmed: true };
    expect(checkSelfScoring(ALL, input)).toBe("Điều kiện 1.2: Vượt điểm tối đa là 3.");
  });

  it("gọi đúng tên mục thưởng khi điểm sai", () => {
    const bonus = makeCondition("2", { code: "DT2", kind: "bonus", maxPoints: 21 });
    const input = { scores: { DT2: "22" }, boardConfirmed: true };
    expect(checkSelfScoring([bonus], input)).toBe("Mục thưởng 2: Vượt điểm tối đa là 21.");
  });

  it("bỏ qua điểm của mục vừa mất minh chứng hoặc đã nộp, không chặn cả lần gửi", () => {
    const input = { scores: { ...scores, "TC1.ND1.3": "9", "TC1.ND1.8": "9" }, boardConfirmed: true };
    expect(checkSelfScoring([...ALL, submitted], input)).toBeUndefined();
  });

  it.each([
    ["Đoàn trường tự chấm", "TC1.ND1.5"],
    ["không có thật", "TC9.ND9.9"],
  ])("từ chối điểm gửi cho điều kiện %s", (_case, code) => {
    const input = { scores: { ...scores, [code]: "1" }, boardConfirmed: true };
    expect(checkSelfScoring(ALL, input)).toMatch(/không khớp/);
  });
});

describe("keepOpenedScores", () => {
  const withScore = (selfScore: number) => [makeCondition("1.7", {}, { selfScore })];

  it("ô vừa sửa thì nhớ điểm đang lưu lúc đó, màn tải lại cũng không đổi theo điểm người khác lưu", () => {
    const edits = { "TC1.ND1.7": "3" };
    const opened = keepOpenedScores(withScore(1), edits, {});
    expect(opened).toEqual({ "TC1.ND1.7": "1" });
    expect(keepOpenedScores(withScore(2), edits, opened)).toBe(opened);
  });

  it("bị từ chối rồi thì nhớ lại từ điểm vừa tải", () => {
    expect(keepOpenedScores(withScore(2), { "TC1.ND1.7": "3" }, {})).toEqual({ "TC1.ND1.7": "2" });
  });

  it("nhớ cả mục bị trả lại; ô chưa có điểm hoặc mục không còn trên màn thì nhớ là trống", () => {
    const returned = makeCondition("1.6", { status: "needs_supplement" }, { selfScore: 4 });
    const edits = { [ready.code]: "3", [returned.code]: "1", "TC1.ND9.9": "1" };
    expect(keepOpenedScores([ready, returned], edits, {})).toEqual({
      [ready.code]: "", [returned.code]: "4", "TC1.ND9.9": "",
    });
  });
});

describe("checkUnseenChanges", () => {
  const saved = makeCondition("1.7", {}, { selfScore: 4 });
  const openedDeclarations = getDeclarationVersions([ready, saved]);
  const check = (scores: ScoreDraft, openedScores: ScoreDraft) =>
    checkUnseenChanges([ready, saved], { scores, openedScores, openedDeclarations }, isScorable);

  it("từ chối khi lần gửi đè lên điểm người khác vừa lưu, vừa xóa hoặc vừa nhập cho mục mới", () => {
    expect(check({ "TC1.ND1.7": "2" }, { "TC1.ND1.7": "2" })).toMatch(/^Điều kiện 1.7: nơi khác vừa lưu 4 điểm\.\n/);
    expect(check({ "TC1.ND1.1": "3", "TC1.ND1.7": "4" }, { "TC1.ND1.1": "3", "TC1.ND1.7": "4" })).toMatch(
      /^Điều kiện 1.1: nơi khác vừa xóa điểm\.\n/,
    );
    expect(check({}, {})).toMatch(/^Điều kiện 1.7: nơi khác vừa lưu 4 điểm/);
  });

  it("nhiều mục cùng bị trùng thì nêu đủ từng mục kèm điểm đang lưu, vì lần gửi sau không báo lại", () => {
    const zero = makeCondition("1.8", {}, { selfScore: 0 });
    const scores = { "TC1.ND1.1": "3", "TC1.ND1.7": "2", "TC1.ND1.8": "1" };
    const submission = {
      scores, openedScores: { "TC1.ND1.1": "5" }, openedDeclarations: getDeclarationVersions([ready, saved, zero]),
    };
    expect(checkUnseenChanges([ready, saved, zero], submission, isScorable)?.split("\n")).toEqual([
      "Điều kiện 1.1: nơi khác vừa xóa điểm.",
      "Điều kiện 1.7: nơi khác vừa lưu 4 điểm.",
      "Điều kiện 1.8: nơi khác vừa lưu 0 điểm.",
      "Xem lại ô điểm trên màn. Bấm gửi lần nữa là nộp điểm đang hiện ở đó.",
    ]);
  });

  it("cho gửi điểm vừa sửa trên màn, và khi điểm mới lưu trùng với điểm đang gửi", () => {
    expect(check({ "TC1.ND1.1": "5", "TC1.ND1.7": "2" }, { "TC1.ND1.1": "", "TC1.ND1.7": "4" })).toBeUndefined();
    expect(check({ "TC1.ND1.7": " 4 " }, { "TC1.ND1.7": "" })).toBeUndefined();
  });
});

describe("checkUnseenChanges, phần kê khai", () => {
  const reply = (items: Condition[], scores: ScoreDraft, opened = [ready]) =>
    checkUnseenChanges(
      items,
      { scores, openedScores: {}, openedDeclarations: getDeclarationVersions(opened) },
      isScorable,
    );
  const changed = { ...ready, entry: { ...ready.entry, links: [{ ...ready.entry.links[0], url: "https://drive.google.com/khac" }] } };

  it("từ chối khi nơi khác vừa thay link, và nhắc xem lại phần kê khai", () => {
    expect(reply([changed], { "TC1.ND1.1": "3" })?.split("\n")).toEqual([
      "Điều kiện 1.1: nơi khác vừa sửa phần kê khai.",
      "Xem lại phần kê khai đó và ô điểm trên màn. Bấm gửi lần nữa là nộp nội dung đang lưu kèm điểm đang hiện ở đó.",
    ]);
  });

  it("từ chối khi mục đang định nộp vừa mất minh chứng, hoặc mục khác vừa đủ minh chứng", () => {
    const emptied = { ...ready, entry: noEvidence.entry };
    expect(reply([emptied], { "TC1.ND1.1": "3" })).toMatch(/^Điều kiện 1.1: nơi khác vừa sửa phần kê khai\.\n/);
    expect(reply([ready], {}, [emptied])).toMatch(/Điều kiện 1.1: nơi khác vừa sửa phần kê khai\./);
  });

  it("mục không nằm trong lần gửi thì không báo", () => {
    expect(reply([{ ...changed, status: "submitted", closedReason: "Mục này đã nộp rồi." }], { "TC1.ND1.1": "3" })).toBeUndefined();
    expect(reply([{ ...ready, entry: noEvidence.entry }], {})).toBeUndefined();
  });
});

describe("checkSendable", () => {
  it("lần đầu gửi được kể cả khi chưa điều kiện nào đủ minh chứng", () => {
    expect(checkSendable([noEvidence, partial], { isSubmitted: false, isPastDeadline: false })).toBeUndefined();
  });

  it("quá hạn của kỳ thì không gửi hồ sơ trống, kể cả khi còn mục có hạn riêng chưa kê khai đủ", () => {
    const pastDeadline = { isSubmitted: false, isPastDeadline: true };
    expect(checkSendable([overdue, noEvidence], pastDeadline)).toMatch(/^Đã hết hạn nộp hồ sơ\. .*hạn riêng/);
    expect(checkSendable([overdue, ready], pastDeadline)).toBeUndefined();
  });

  it("còn hạn của kỳ thì mục đã hết hạn riêng không chặn lần gửi đầu", () => {
    expect(checkSendable([overdue, noEvidence], { isSubmitted: false, isPastDeadline: false })).toBeUndefined();
  });

  it("đã gửi rồi thì phải có mục mới kê khai đủ", () => {
    const sent = { isSubmitted: true, isPastDeadline: false };
    expect(checkSendable([submitted, noEvidence], sent)).toMatch(/không có mục nào mới/);
    expect(checkSendable([submitted, returned], sent)).toMatch(/không có mục nào mới/);
    expect(checkSendable([submitted, ready], sent)).toBeUndefined();
  });

  it("mọi mục chưa nộp đều hết hạn thì báo hết hạn; còn một mục còn hạn thì gửi được", () => {
    expect(checkSendable([submitted, overdue, schoolScored], { isSubmitted: true, isPastDeadline: true })).toBe("Đã hết hạn nộp hồ sơ.");
    expect(checkSendable([overdue, ready], { isSubmitted: false, isPastDeadline: false })).toBeUndefined();
  });
});

describe("checkScoreDraft", () => {
  it("cho phép còn ô trống hoặc chưa gửi đủ ô", () => {
    expect(checkScoreDraft(ALL, { "TC1.ND1.1": "", "TC1.ND1.2": "3" })).toBeUndefined();
    expect(checkScoreDraft(ALL, {})).toBeUndefined();
  });

  it("vẫn từ chối điểm sai và điểm của điều kiện đang khóa", () => {
    expect(checkScoreDraft(ALL, { "TC1.ND1.2": "4" })).toBe("Điều kiện 1.2: Vượt điểm tối đa là 3.");
    expect(checkScoreDraft(ALL, { "TC1.ND1.3": "" })).toMatch(/không khớp với phần đã kê khai/);
  });
});

describe("parseSelfScoring", () => {
  it("đọc đúng dạng và bỏ trường lạ", () => {
    const input = { scores: { a: "1" }, openedScores: { a: "" }, openedDeclarations: { a: "v1" }, boardConfirmed: true };
    expect(parseSelfScoring({ ...input, unitId: "khoa-b" })).toEqual(input);
  });

  it.each([
    ["rỗng", null],
    ["thiếu điểm", { openedScores: {}, openedDeclarations: {}, boardConfirmed: true }],
    ["thiếu điểm lúc mở màn", { scores: {}, openedDeclarations: {}, boardConfirmed: true }],
    ["thiếu phần kê khai lúc mở màn", { scores: {}, openedScores: {}, boardConfirmed: true }],
    ["điểm là mảng", { scores: ["1"], openedScores: {}, openedDeclarations: {}, boardConfirmed: true }],
    ["điểm không phải chữ", { scores: { a: 1 }, openedScores: {}, openedDeclarations: {}, boardConfirmed: true }],
    ["xác nhận không phải đúng hoặc sai", { scores: {}, openedScores: {}, openedDeclarations: {}, boardConfirmed: "true" }],
  ])("từ chối dữ liệu %s", (_case, input) => {
    expect(parseSelfScoring(input)).toBeNull();
  });
});
