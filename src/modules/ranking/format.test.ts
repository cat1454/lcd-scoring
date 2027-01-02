import { BigNumber } from "@prisma/orm-postgres/runtime";
import { describe, expect, it } from "vitest";

import type { RankingAwardTitle, RankingBoard, RankingRow } from "./board-state";
import { describeQuota, formatSchoolYear, formatScore, getAwardTitleTone } from "./format";
import { toRankingViewData } from "./view-model";

const pts = (value: number | string) => new BigNumber(value);

const TITLES: RankingAwardTitle[] = [
  { code: "gold", name: "Cờ thi đua", position: 1, minTotalScore: pts(90), quotaPercent: pts(25) },
  { code: "silver", name: "Bằng khen", position: 2, minTotalScore: pts(90), quotaPercent: null },
  { code: "none", name: "Không đạt", position: 3, minTotalScore: null, quotaPercent: null },
];

function makeRow(unitId: string, unitName: string, total: string, criteria: string, extra: Partial<RankingRow> = {}): RankingRow {
  return {
    unitId,
    unitName,
    criteriaScore: pts(criteria),
    bonusScore: pts(0),
    deductionScore: pts(0),
    totalScore: pts(total),
    rank: null,
    titleCode: null,
    councilDecision: null,
    ...extra,
  };
}

function makeBoard(overrides: Partial<RankingBoard> = {}): RankingBoard {
  return {
    period: { id: "p1", schoolYear: "2026-2027", publishedAt: null },
    criteriaSet: { id: "c1", version: 1, bonusCap: pts(10) },
    awardTitles: TITLES,
    missing: [],
    rows: [],
    councilCase: null,
    version: "v1",
    ...overrides,
  };
}

describe("formatScore và formatSchoolYear", () => {
  it.each([
    ["0", "0"],
    ["-0.00", "0"],
    ["80.00", "80"],
    ["80.50", "80,5"],
    ["12.3456", "12,3456"],
    ["1000.5", "1.000,5"],
    ["1000000.0001", "1.000.000,0001"],
    ["-1.25", "-1,25"],
    ["00080.00", "80"],
  ])("định dạng %s thành %s mà không làm tròn", (input, expected) => {
    expect(formatScore(input)).toBe(expected);
  });

  it("đổi dấu gạch nối năm học sang gạch ngang dài", () => {
    expect(formatSchoolYear("2026-2027")).toBe("2026–2027");
  });
});

describe("getAwardTitleTone", () => {
  it("chọn sắc thái theo cấu hình cho cả BigNumber và chuỗi", () => {
    expect(getAwardTitleTone({ minTotalScore: pts(80), quotaPercent: pts(20) })).toBe("info");
    expect(getAwardTitleTone({ minTotalScore: "80", quotaPercent: null })).toBe("success");
    expect(getAwardTitleTone({ minTotalScore: null, quotaPercent: null })).toBe("neutral");
  });
});

describe("describeQuota", () => {
  it("sinh câu chuẩn từ cấu hình 80 điểm và 20%", () => {
    expect(describeQuota({
      titleName: "Xuất sắc",
      minTotalScore: "80",
      quotaPercent: "20",
      eligibleCount: 5,
      maxSeats: 1,
    })).toBe("5 Liên chi đoàn đạt từ 80 điểm, nên Xuất sắc tối đa 1 suất (20% của 5, làm tròn xuống).");
  });

  it("dùng đúng ngưỡng, phần trăm và tên danh hiệu từ cấu hình khác", () => {
    expect(describeQuota({
      titleName: "Cờ thi đua",
      minTotalScore: "92.5",
      quotaPercent: "12.5",
      eligibleCount: 9,
      maxSeats: 1,
    })).toBe("9 Liên chi đoàn đạt từ 92,5 điểm, nên Cờ thi đua tối đa 1 suất (12,5% của 9, làm tròn xuống).");
  });

  it("xử lý trường hợp không có mốc điểm tối thiểu", () => {
    expect(describeQuota({
      titleName: "Hạng nhất",
      minTotalScore: null,
      quotaPercent: "30",
      eligibleCount: 7,
      maxSeats: 2,
    })).toBe("7 Liên chi đoàn trong kỳ, nên Hạng nhất tối đa 2 suất (30% của 7, làm tròn xuống).");
  });

  it("ghi rõ chưa tính được khi còn thiếu điểm", () => {
    expect(describeQuota({
      titleName: "Xuất sắc",
      minTotalScore: "80",
      quotaPercent: "20",
      eligibleCount: null,
      maxSeats: null,
    })).toBe("Chưa tính được số suất Xuất sắc vì còn Liên chi đoàn thiếu điểm chính thức (20% số Liên chi đoàn đạt từ 80 điểm, làm tròn xuống).");
  });
});

describe("toRankingViewData khi chưa công bố", () => {
  it("tính số lượng, số suất và loại bỏ hoàn toàn BigNumber", () => {
    const view = toRankingViewData(makeBoard({
      rows: [
        makeRow("a", "Đơn vị A", "100.25", "90.25", { rank: 1, titleCode: "gold" }),
        makeRow("b", "Đơn vị B", "95", "85", { rank: 2, titleCode: "silver" }),
        makeRow("c", "Đơn vị C", "90", "80", { rank: 3, titleCode: "silver" }),
        makeRow("d", "Đơn vị D", "90", "80", { rank: 3, titleCode: "silver" }),
        makeRow("e", "Đơn vị E", "70", "60", { rank: 5, titleCode: "none" }),
      ],
    }));
    expect(view.quota).toEqual({
      titleName: "Cờ thi đua", minTotalScore: "90", quotaPercent: "25", eligibleCount: 4, maxSeats: 1,
    });
    expect(view.awardTitles.map(({ code, count }) => [code, count])).toEqual([
      ["gold", 1], ["silver", 3], ["none", 1],
    ]);
    expect(typeof view.rows[0].totalScore).toBe("string");
    expect(view.rows[0].totalScore).toBe("100.25");
    expect(view.description).toBe("Năm học 2026–2027 · Chưa công bố");
  });

  it("còn thiếu điểm thì chưa tính số suất và số lượng danh hiệu", () => {
    const view = toRankingViewData(makeBoard({
      missing: [{ unitId: "a", unitName: "Đơn vị A", items: [{ code: "TC1.1", title: "Mục 1", kind: "condition" }] }],
      rows: [makeRow("a", "Đơn vị A", "95", "90")],
    }));
    expect(view.quota?.eligibleCount).toBeNull();
    expect(view.quota?.maxSeats).toBeNull();
    expect(view.awardTitles.every(({ count }) => count === null)).toBe(true);
  });
});

describe("toRankingViewData khi có Hội đồng và khi đã công bố", () => {
  it("dựng đúng danh sách ứng viên chờ Hội đồng theo thứ tự unitIds", () => {
    const view = toRankingViewData(makeBoard({
      councilCase: { titleCode: "gold", seats: 1, unitIds: ["b", "a"] },
      rows: [
        makeRow("a", "Đơn vị A", "100", "90"),
        makeRow("b", "Đơn vị B", "100", "90"),
      ],
    }));
    expect(view.councilCase?.titleName).toBe("Cờ thi đua");
    expect(view.councilCase?.candidates.map(({ unitId }) => unitId)).toEqual(["b", "a"]);
    expect(view.rows.every(({ isWaitingCouncil }) => isWaitingCouncil)).toBe(true);
  });

  it("gom lý do quyết định của Hội đồng khi đã công bố", () => {
    const view = toRankingViewData(makeBoard({
      period: { id: "p1", schoolYear: "2026-2027", publishedAt: new Date("2027-08-10T02:30:00Z") },
      rows: [
        makeRow("a", "Đơn vị A", "100", "90", { rank: 1, titleCode: "gold", councilDecision: "  Ưu tiên phong trào  " }),
        makeRow("b", "Đơn vị B", "100", "90", { rank: 2, titleCode: "silver", councilDecision: "Ưu tiên phong trào" }),
      ],
    }));
    expect(view.description).toContain("Đã công bố lúc");
    expect(view.councilDecisions).toEqual([
      { reason: "Ưu tiên phong trào", unitNames: ["Đơn vị A", "Đơn vị B"] },
    ]);
  });
});
