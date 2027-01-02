import { BigNumber } from "@prisma/orm-postgres/runtime";
import { describe, expect, it } from "vitest";

import {
  type BoardAwardTitle,
  type BoardEntry,
  type BoardItem,
  buildRankingBoard,
  computeBoardVersion,
  type RankingBoardInput,
  type SavedRankingResult,
} from "./board-state";

const pts = (value: number | string) => new BigNumber(value);
const PERIOD = { id: "p1", schoolYear: "2026-2027", publishedAt: null };
const CRITERIA_SET = { id: "c1", version: 1, bonusCap: pts(10) };
const AWARD_TITLES: BoardAwardTitle[] = [
  {
    code: "excellent", name: "Xuất sắc", position: 1, minTotalScore: pts(80),
    quotaPercent: pts(20), quotaRounding: "down", tieBreakers: ["criteria_score", "council"],
  },
  {
    code: "advanced", name: "Tiên tiến", position: 2, minTotalScore: pts(80),
    quotaPercent: null, quotaRounding: null, tieBreakers: [],
  },
  {
    code: "not_achieved", name: "Chưa đạt danh hiệu", position: 3, minTotalScore: null,
    quotaPercent: null, quotaRounding: null, tieBreakers: [],
  },
];
const ITEMS: BoardItem[] = [
  { id: "cond-1", code: "TC1.ND1.1", title: "Điều kiện 1", kind: "condition", requiresDeclaration: true },
  { id: "bonus-decl", code: "DT1", title: "Thưởng kê khai", kind: "bonus", requiresDeclaration: true },
  { id: "bonus-auto", code: "DT2", title: "Thưởng tự nhập", kind: "bonus", requiresDeclaration: false },
  { id: "ded-1", code: "TR1", title: "Trừ điểm", kind: "deduction", requiresDeclaration: false },
];
const UNITS = [
  { id: "a", name: "Đơn vị A" },
  { id: "b", name: "Đơn vị B" },
];

function board(change: Partial<RankingBoardInput> = {}) {
  return buildRankingBoard({
    period: PERIOD, criteriaSet: CRITERIA_SET, awardTitles: AWARD_TITLES,
    items: ITEMS, units: UNITS, entries: [], savedResults: [], ...change,
  });
}

function entry(unitId: string, itemId: string, score: number | null, status: BoardEntry["status"] = "scored", isSubmittedByUnit = false): BoardEntry {
  return { unitId, itemId, status, officialScore: score === null ? null : pts(score), isSubmittedByUnit };
}

describe("thiếu điểm", () => {
  it("điều kiện chưa có bản ghi hoặc đơn vị chưa có hồ sơ đều bị tính thiếu", () => {
    const result = board({ entries: [entry("a", "cond-1", 80)] });
    expect(result.missing).toEqual([
      { unitId: "b", unitName: "Đơn vị B", items: [{ code: "TC1.ND1.1", title: "Điều kiện 1", kind: "condition" }] },
    ]);
  });

  it("có officialScore nhưng trạng thái chưa chốt (needs_supplement, submitted) vẫn tính thiếu và không cộng", () => {
    const result = board({
      entries: [entry("a", "cond-1", 90, "needs_supplement"), entry("b", "cond-1", 70, "submitted")],
    });
    expect(result.missing).toHaveLength(2);
    expect(result.rows.map(({ unitId, totalScore }) => [unitId, totalScore.toNumber()])).toEqual([["a", 0], ["b", 0]]);
  });

  it("trạng thái scored, approved, locked kể cả 0 điểm đều đủ điểm", () => {
    const units = [{ id: "a", name: "A" }, { id: "b", name: "B" }, { id: "c", name: "C" }];
    const result = board({
      units,
      entries: [entry("a", "cond-1", 0, "scored"), entry("b", "cond-1", 0, "approved"), entry("c", "cond-1", 0, "locked")],
    });
    expect(result.missing).toEqual([]);
  });

  it("mục thưởng đã nộp chưa chấm bị tính thiếu; thưởng tự nhập, thưởng không nộp và mục trừ không tính thiếu", () => {
    const result = board({
      entries: [
        entry("a", "cond-1", 80),
        entry("a", "bonus-decl", null, "submitted", true),
        entry("b", "cond-1", 85),
        entry("b", "bonus-decl", null, "not_submitted", false),
      ],
    });
    expect(result.missing).toEqual([
      { unitId: "a", unitName: "Đơn vị A", items: [{ code: "DT1", title: "Thưởng kê khai", kind: "bonus" }] },
    ]);
  });

  it("cộng điểm thưởng tự nhập kèm cắt trần bonusCap và trừ điểm trừ có điểm chính thức", () => {
    const result = board({
      entries: [
        entry("a", "cond-1", 80),
        entry("a", "bonus-auto", 12, "scored"),
        entry("a", "ded-1", 2, "scored"),
        entry("b", "cond-1", 70),
      ],
    });
    const rowA = result.rows.find(({ unitId }) => unitId === "a")!;
    expect([rowA.criteriaScore, rowA.bonusScore, rowA.deductionScore, rowA.totalScore].map(Number)).toEqual([80, 10, 2, 88]);
  });
});

describe("chưa công bố", () => {
  it("còn mục thiếu thì rank, titleCode và councilCase đều null, xếp theo tổng điểm giảm dần", () => {
    const result = board({ entries: [entry("a", "cond-1", 60), entry("b", "cond-1", 90), entry("b", "bonus-decl", null, "submitted", true)] });
    expect(result.councilCase).toBeNull();
    expect(result.rows.map(({ unitId, rank, titleCode, totalScore }) => [unitId, rank, titleCode, totalScore.toNumber()])).toEqual([
      ["b", null, null, 90],
      ["a", null, null, 60],
    ]);
  });

  it("đủ điểm thì dùng rankUnits để tính hạng, danh hiệu và trường hợp chờ Hội đồng", () => {
    const units = ["a", "b", "c", "d", "e"].map((id) => ({ id, name: id }));
    const entries = [
      entry("a", "cond-1", 100), entry("b", "cond-1", 100),
      entry("c", "cond-1", 90), entry("d", "cond-1", 85), entry("e", "cond-1", 80),
    ];
    const result = board({ units, entries });
    expect(result.missing).toEqual([]);
    expect(result.councilCase).toEqual({ titleCode: "excellent", seats: 1, unitIds: ["a", "b"] });
    expect(result.rows.map(({ unitId, rank, titleCode }) => [unitId, rank, titleCode])).toEqual([
      ["a", null, null], ["b", null, null], ["c", 3, "advanced"], ["d", 4, "advanced"], ["e", 5, "advanced"],
    ]);
  });
});

describe("đã công bố", () => {
  it("lấy nguyên RankingResult đã lưu, không tính lại từ DossierEntry", () => {
    const savedResults: SavedRankingResult[] = [
      {
        unitId: "b", criteriaScore: pts(95), bonusScore: pts(5), deductionScore: pts(0),
        totalScore: pts(100), rank: 1, titleCode: "excellent", councilDecision: "Quyết định mẫu",
      },
      {
        unitId: "a", criteriaScore: pts(70), bonusScore: pts(0), deductionScore: pts(2),
        totalScore: pts(68), rank: 2, titleCode: "not_achieved", councilDecision: null,
      },
    ];
    const result = board({
      period: { ...PERIOD, publishedAt: new Date("2027-08-10T00:00:00Z") },
      entries: [entry("a", "cond-1", 180)],
      savedResults,
    });
    expect(result.missing).toEqual([]);
    expect(result.councilCase).toBeNull();
    expect(result.rows.map(({ unitId, totalScore, rank, titleCode, councilDecision }) => ({
      unitId, totalScore: totalScore.toNumber(), rank, titleCode, councilDecision,
    }))).toEqual([
      { unitId: "b", totalScore: 100, rank: 1, titleCode: "excellent", councilDecision: "Quyết định mẫu" },
      { unitId: "a", totalScore: 68, rank: 2, titleCode: "not_achieved", councilDecision: null },
    ]);
  });
});

describe("version", () => {
  const row = (unitId: string, criteria: string, bonus: string, deduction: string) => ({
    unitId, criteriaScore: pts(criteria), bonusScore: pts(bonus), deductionScore: pts(deduction),
    totalScore: pts(criteria).plus(bonus).minus(deduction),
  });

  it("ổn định không phụ thuộc thứ tự đơn vị và chuẩn hóa số thập phân", () => {
    const v1 = computeBoardVersion("p1", "c1", [row("b", "80.00", "5.0", "0"), row("a", "70", "0", "0")]);
    const v2 = computeBoardVersion("p1", "c1", [row("a", "70.000", "0.0", "0.0"), row("b", "80", "5", "0")]);
    expect(v1).toBe(v2);
  });

  it("đổi khi bất kỳ thành phần điểm nào đổi dù tổng điểm giữ nguyên", () => {
    const v1 = computeBoardVersion("p1", "c1", [row("a", "80", "2", "0")]);
    const v2 = computeBoardVersion("p1", "c1", [row("a", "82", "0", "0")]);
    const v3 = computeBoardVersion("p1", "c1", [row("a", "80", "4", "2")]);
    expect(new Set([v1, v2, v3]).size).toBe(3);
  });
});
