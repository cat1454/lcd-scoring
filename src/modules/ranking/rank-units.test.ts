import { BigNumber } from "@prisma/orm-postgres/runtime";
import { describe, expect, it } from "vitest";

import { rankUnits, type AwardTitleRule } from "./rank-units";

const excellent: AwardTitleRule = {
  code: "excellent", position: 1, minTotalScore: new BigNumber(80),
  quotaPercent: new BigNumber(20), quotaRounding: "down", tieBreakers: ["criteria_score", "council"],
};
const advanced: AwardTitleRule = {
  code: "advanced", position: 2, minTotalScore: new BigNumber(80), quotaPercent: null, quotaRounding: null, tieBreakers: [],
};
const notAchieved: AwardTitleRule = { ...advanced, code: "not_achieved", position: 3, minTotalScore: null };
const TITLES = [excellent, advanced, notAchieved];

/** Mỗi đơn vị là [tổng điểm, điểm bộ tiêu chí]; mã đơn vị theo thứ tự a, b, c... */
type Scores = [total: number, criteria?: number];

function rank(scores: Scores[], titles = TITLES, councilUnitIds?: readonly string[]) {
  const units = scores.map(([total, criteria = 70], index) => ({
    unitId: String.fromCharCode("a".charCodeAt(0) + index),
    criteriaScore: new BigNumber(criteria),
    totalScore: new BigNumber(total),
  }));
  const { results, councilCase } = rankUnits(units, titles, councilUnitIds);
  return {
    councilCase,
    ranks: Object.fromEntries(results.map(({ unitId, rank }) => [unitId, rank])),
    titles: Object.fromEntries(results.map(({ unitId, titleCode }) => [unitId, titleCode])),
    order: results.map(({ unitId }) => unitId).join(""),
  };
}

const descending = (count: number): Scores[] => Array.from({ length: count }, (_, index) => [150 - index]);
const countOf = (titles: Record<string, string | null>, code: string) => Object.values(titles).filter((title) => title === code).length;

describe("mốc điểm", () => {
  it("đúng 80 điểm là Tiên tiến, dưới 80 là Chưa đạt danh hiệu", () => {
    expect(rank([[80], [79.99], [80.01]]).titles).toEqual({ a: "advanced", b: "not_achieved", c: "advanced" });
  });

  it("mốc lấy từ cấu hình", () => {
    const minTotalScore = new BigNumber(90);
    const titles = [{ ...excellent, minTotalScore }, { ...advanced, minTotalScore }, notAchieved];
    expect(rank([[90], [89]], titles).titles).toEqual({ a: "advanced", b: "not_achieved" });
  });
});

describe("số suất Xuất sắc", () => {
  it.each([
    [4, 0], [5, 1], [7, 1], [9, 1], [10, 2],
  ])("%i đơn vị đạt từ 80 điểm thì có %i suất", (count, seats) => {
    const { titles } = rank(descending(count));
    expect(countOf(titles, "excellent")).toBe(seats);
    expect(countOf(titles, "advanced")).toBe(count - seats);
  });

  it("đơn vị dưới mốc không được tính vào số suất", () => {
    const { titles } = rank([...descending(4), [79], [60]]);
    expect(countOf(titles, "excellent")).toBe(0);
  });

  it.each([
    [50, 5, 2], [12.5, 7, 0], [12.5, 8, 1], [100, 3, 3],
  ])("phần trăm lấy từ cấu hình: %d%% của %i đơn vị là %i suất", (percent, count, seats) => {
    const titles = [{ ...excellent, quotaPercent: new BigNumber(percent) }, advanced, notAchieved];
    expect(countOf(rank(descending(count), titles).titles, "excellent")).toBe(seats);
  });
});

describe("thứ hạng", () => {
  it("bằng tổng điểm thì cùng hạng, hạng sau bỏ cách, kể cả khi điểm bộ tiêu chí khác nhau", () => {
    const { ranks, councilCase } = rank([[100], [90, 75], [90, 60], [85]]);
    expect(ranks).toEqual({ a: 1, b: 2, c: 2, d: 4 });
    expect(councilCase).toBeNull();
  });

  it("trả về theo thứ tự hạng", () => {
    expect(rank([[81], [100], [90]]).order).toBe("bca");
  });
});

describe("đồng điểm ở suất cuối", () => {
  it("điểm bộ tiêu chí cao hơn thì được suất và xếp trên", () => {
    const { titles, ranks, councilCase } = rank([[100, 70], [100, 75], [90], [85], [80]]);
    expect(titles).toMatchObject({ a: "advanced", b: "excellent" });
    expect(ranks).toEqual({ a: 2, b: 1, c: 3, d: 4, e: 5 });
    expect(councilCase).toBeNull();
  });

  it("các đơn vị bằng tổng điểm nhưng không được suất vẫn cùng hạng", () => {
    const { ranks } = rank([[100, 80], [100, 75], [100, 70], [85], [80]]);
    expect(ranks).toEqual({ a: 1, b: 2, c: 2, d: 4, e: 5 });
  });

  it("vẫn bằng thì chờ Hội đồng, không tự vượt số suất", () => {
    const { titles, ranks, councilCase } = rank([[100, 75], [100, 75], [90], [85], [80]]);
    expect(councilCase).toEqual({ titleCode: "excellent", seats: 1, unitIds: ["a", "b"] });
    expect(titles).toEqual({ a: null, b: null, c: "advanced", d: "advanced", e: "advanced" });
    expect(ranks).toEqual({ a: null, b: null, c: 3, d: 4, e: 5 });
  });

  it("chỉ đưa ra Hội đồng phần còn tranh nhau, đơn vị đã rõ thì xếp luôn", () => {
    const { titles, ranks, councilCase } = rank([
      [100, 80], [100, 75], [100, 75], [100, 60], [90], [89], [88], [87], [86], [85],
    ]);
    expect(councilCase).toEqual({ titleCode: "excellent", seats: 1, unitIds: ["b", "c"] });
    expect(titles).toMatchObject({ a: "excellent", b: null, c: null, d: "advanced", e: "advanced" });
    expect(ranks).toMatchObject({ a: 1, b: null, c: null, d: 3, e: 5 });
  });

  it("đủ suất cho mọi đơn vị đồng điểm thì không xét thêm", () => {
    const { titles, ranks, councilCase } = rank([[100, 75], [100, 60], ...descending(8).map(([total]): Scores => [total - 60])]);
    expect(titles).toMatchObject({ a: "excellent", b: "excellent" });
    expect(ranks).toMatchObject({ a: 1, b: 1, c: 3 });
    expect(councilCase).toBeNull();
  });

  it("hết suất rồi mới đồng điểm, hoặc không có suất nào, thì không cần Hội đồng", () => {
    expect(rank([[100], [90], [90], [85], [80]]).councilCase).toBeNull();
    expect(rank([[100], [100], [90], [85]]).councilCase).toBeNull();
  });

  it("thứ tự xét lấy từ cấu hình: bỏ điểm bộ tiêu chí thì đưa thẳng ra Hội đồng", () => {
    const councilOnly: AwardTitleRule = { ...excellent, tieBreakers: ["council"] };
    const { councilCase } = rank([[100, 75], [100, 70], [90], [85], [80]], [councilOnly, advanced, notAchieved]);
    expect(councilCase?.unitIds).toEqual(["a", "b"]);
  });
});

describe("đầu vào", () => {
  it("không có đơn vị nào thì kết quả rỗng", () => {
    expect(rankUnits([], TITLES)).toEqual({ results: [], councilCase: null });
  });

  it("thứ tự danh hiệu theo position, không theo thứ tự trong mảng", () => {
    expect(rank(descending(5), [notAchieved, advanced, excellent]).titles).toMatchObject({ a: "excellent", b: "advanced" });
  });

  it("không đổi dữ liệu đưa vào", () => {
    const units = Object.freeze([1, 2].map((total) => Object.freeze({
      unitId: String(total), criteriaScore: new BigNumber(0), totalScore: new BigNumber(total),
    })));
    rankUnits(units, Object.freeze([...TITLES].reverse()));
    expect(units.map(({ unitId }) => unitId)).toEqual(["1", "2"]);
  });

  it.each([
    ["thiếu danh hiệu không có mốc ở cuối", [excellent, advanced]],
    ["giới hạn số suất ở danh hiệu không phải cao nhất", [{ ...advanced, position: 1 }, { ...excellent, position: 2 }, notAchieved]],
    ["chưa có danh hiệu nào", []],
  ])("báo lỗi khi cấu hình %s", (_name, titles) => {
    expect(() => rankUnits([], titles)).toThrow(RangeError);
  });
});

describe("quyết định của Hội đồng thi đua", () => {
  it("chọn một đơn vị được suất, xếp trên đơn vị còn lại cùng tổng điểm", () => {
    const { titles, ranks, order, councilCase } = rank(
      [[100, 75], [100, 75], [90], [85], [80]], TITLES, ["b"],
    );
    expect(councilCase).toBeNull();
    expect(titles).toEqual({ a: "advanced", b: "excellent", c: "advanced", d: "advanced", e: "advanced" });
    expect(ranks).toEqual({ a: 2, b: 1, c: 3, d: 4, e: 5 });
    expect(order).toBe("bacde");
  });

  it("nhiều suất tranh chấp: đơn vị được chọn cùng hạng, đơn vị thua xếp sau", () => {
    const scores: Scores[] = [
      [105], [100, 75], [100, 75], [100, 75],
      ...Array.from({ length: 11 }, (_, index): Scores => [90 - index]),
    ];
    const { titles, ranks, councilCase } = rank(scores, TITLES, ["b", "d"]);
    expect(councilCase).toBeNull();
    expect(titles).toMatchObject({ a: "excellent", b: "excellent", c: "advanced", d: "excellent", e: "advanced" });
    expect(ranks).toMatchObject({ a: 1, b: 2, c: 4, d: 2, e: 5 });
  });

  it("đã có đơn vị cùng tổng điểm được suất nhờ điểm bộ tiêu chí thì cùng hạng với đơn vị Hội đồng chọn", () => {
    const scores: Scores[] = [
      [100, 80], [100, 75], [100, 75], [100, 60], [90], [89], [88], [87], [86], [85],
    ];
    const { titles, ranks, order, councilCase } = rank(scores, TITLES, ["c"]);
    expect(councilCase).toBeNull();
    expect(titles).toMatchObject({ a: "excellent", b: "advanced", c: "excellent", d: "advanced", e: "advanced" });
    expect(ranks).toMatchObject({ a: 1, b: 3, c: 1, d: 3, e: 5 });
    expect(order.slice(0, 4)).toBe("acbd");
  });
});

describe("danh sách Hội đồng không hợp lệ", () => {
  const twoSeats: Scores[] = [
    [105], [100, 75], [100, 75], [100, 75],
    ...Array.from({ length: 11 }, (_, index): Scores => [90 - index]),
  ];
  const withCriteriaWinner: Scores[] = [
    [100, 80], [100, 75], [100, 75], [100, 60], [90], [89], [88], [87], [86], [85],
  ];

  it.each([
    ["thiếu suất khi cần 1", [[100, 75], [100, 75], [90], [85], [80]] as Scores[], []],
    ["thiếu suất khi cần 2", twoSeats, ["b"]],
    ["thừa suất", [[100, 75], [100, 75], [90], [85], [80]] as Scores[], ["a", "b"]],
    ["trùng đơn vị", twoSeats, ["b", "b"]],
    ["đơn vị đã thắng nhờ điểm bộ tiêu chí", withCriteriaWinner, ["a"]],
    ["đơn vị đã thua điểm bộ tiêu chí", withCriteriaWinner, ["d"]],
    ["mã đơn vị lạ", withCriteriaWinner, ["z"]],
    ["không có nhóm chờ nhưng truyền đơn vị", descending(5), ["a"]],
    ["không có nhóm chờ nhưng truyền mảng rỗng", descending(5), []],
    ["không có đơn vị nào nhưng truyền mảng rỗng", [] as Scores[], []],
  ])("ném RangeError khi %s", (_name, scores, councilUnitIds) => {
    expect(() => rank(scores, TITLES, councilUnitIds)).toThrow(RangeError);
  });
});
