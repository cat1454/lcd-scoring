import { BigNumber } from "@prisma/orm-postgres/runtime";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { RankingAwardTitle, RankingBoard, RankingRow } from "../board-state";

vi.mock("@/modules/auth", () => ({ requirePageUser: async () => ({ role: "doan-truong", accountId: "dt-1" }) }));
vi.mock("@/prisma/db", () => ({ db: "db" }));
vi.mock("../actions", () => ({ publishRankingAction: vi.fn(), reopenRankingAction: vi.fn() }));
const readRankingBoard = vi.fn();
vi.mock("../ranking-board", () => ({ readRankingBoard }));

const { RankingScreen } = await import("./ranking-screen");

const pts = (value: number | string) => new BigNumber(value);
const CUSTOM_TITLES: RankingAwardTitle[] = [
  { code: "top", name: "Cờ dẫn đầu", position: 1, minTotalScore: pts(90), quotaPercent: pts(25) },
  { code: "pass", name: "Hoàn thành tốt", position: 2, minTotalScore: pts(90), quotaPercent: null },
  { code: "fail", name: "Chưa xếp loại", position: 3, minTotalScore: null, quotaPercent: null },
];

function makeRow(unitId: string, unitName: string, scores: [string, string, string, string], extra: Partial<RankingRow> = {}): RankingRow {
  return {
    unitId,
    unitName,
    criteriaScore: pts(scores[0]),
    bonusScore: pts(scores[1]),
    deductionScore: pts(scores[2]),
    totalScore: pts(scores[3]),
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
    awardTitles: CUSTOM_TITLES,
    missing: [],
    rows: [],
    councilCase: null,
    version: "v1",
    ...overrides,
  };
}

async function render(board: RankingBoard | null) {
  readRankingBoard.mockResolvedValue(board);
  return renderToStaticMarkup(await RankingScreen());
}

beforeEach(() => {
  readRankingBoard.mockReset();
});

describe("màn Xếp loại: chưa có dữ liệu hoặc thiếu điểm", () => {
  it("chưa có kỳ hoặc chưa chốt bộ tiêu chí thì hiện khối trống hướng dẫn", async () => {
    const html = await render(null);
    expect(html).toContain("Xếp loại");
    expect(html).toContain("Chưa có kỳ đánh giá hoặc chưa chốt bộ tiêu chí");
    expect(html).toContain("/doan-truong/thang-diem");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("Xuất Excel");
  });

  it("còn thiếu điểm thì liệt kê bằng details/summary, không có nút công bố", async () => {
    const html = await render(makeBoard({
      missing: [{
        unitId: "a",
        unitName: "Liên chi đoàn khoa Cơ khí",
        items: [{ code: "TC1.ND1.1", title: "Sinh hoạt chính trị", kind: "condition" }],
      }],
      rows: [makeRow("a", "Liên chi đoàn khoa Cơ khí", ["80.25", "5.5", "0", "85.75"])],
    }));
    expect(html).toContain("Chưa công bố được");
    expect(html).toContain("<details");
    expect(html).toContain("<summary");
    expect(html).toContain("Sinh hoạt chính trị");
    expect(html).toContain("Chưa tính được");
    expect(html).toContain("85,75");
    expect(html).toContain("–");
    expect(html).not.toContain("<button");
  });
});

describe("màn Xếp loại: đủ điểm", () => {
  it("dựng thẻ từ cấu hình động, đủ 7 cột, có nút công bố, không viết tắt hay ghi số bước", async () => {
    const html = await render(makeBoard({
      rows: [
        makeRow("a", "Liên chi đoàn A", ["90", "10", "0", "100"], { rank: 1, titleCode: "top" }),
        makeRow("b", "Liên chi đoàn B", ["90", "5", "2", "93"], { rank: 2, titleCode: "pass" }),
        makeRow("c", "Liên chi đoàn C", ["88", "4", "1", "91"], { rank: 3, titleCode: "pass" }),
        makeRow("d", "Liên chi đoàn D", ["88", "2", "0", "90"], { rank: 4, titleCode: "pass" }),
        makeRow("e", "Liên chi đoàn E", ["70", "0", "0", "70"], { rank: 5, titleCode: "fail" }),
      ],
    }));
    expect(html).toContain("Cờ dẫn đầu");
    expect(html).toContain("4 Liên chi đoàn đạt từ 90 điểm, nên Cờ dẫn đầu tối đa 1 suất (25% của 4, làm tròn xuống).");
    expect(html).toContain("Điểm bộ tiêu chí");
    expect(html).toContain("Điểm thưởng");
    expect(html).toContain("Điểm trừ");
    expect(html).toContain("Chốt và công bố");
    expect(html).not.toContain("Xuất Excel");
    expect(html).not.toContain("LCĐ");
    expect(html).not.toContain("Bước");
  });

  it("có nhóm chờ Hội đồng thì hiện trạng thái chờ, checkbox chọn suất và ô lý do", async () => {
    const html = await render(makeBoard({
      councilCase: { titleCode: "top", seats: 1, unitIds: ["a", "b"] },
      rows: [
        makeRow("a", "Liên chi đoàn A", ["95", "5", "0", "100"]),
        makeRow("b", "Liên chi đoàn B", ["95", "5", "0", "100"]),
      ],
    }));
    expect(html).toContain("Chờ Hội đồng thi đua");
    expect(html).toContain('type="checkbox"');
    expect(html).toContain("Lý do của Hội đồng thi đua");
    expect(html).toContain("Chốt và công bố");
  });
});

describe("màn Xếp loại: đã công bố", () => {
  it("không còn nút công bố và hiện lý do Hội đồng khi có", async () => {
    const html = await render(makeBoard({
      period: { id: "p1", schoolYear: "2026-2027", publishedAt: new Date("2027-08-10T02:30:00Z") },
      rows: [
        makeRow("a", "Liên chi đoàn A", ["95", "5", "0", "100"], {
          rank: 1,
          titleCode: "top",
          councilDecision: "Biên bản họp ngày 09/08/2027",
        }),
      ],
    }));
    expect(html).toContain("Đã công bố lúc");
    expect(html).toContain("Quyết định của Hội đồng thi đua");
    expect(html).toContain("Biên bản họp ngày 09/08/2027");
    expect(html).not.toContain("Chốt và công bố");
    expect(html).toContain("Mở lại để sửa điểm");
  });

  it("ẩn khối quyết định Hội đồng khi không có lý do", async () => {
    const html = await render(makeBoard({
      period: { id: "p1", schoolYear: "2026-2027", publishedAt: new Date("2027-08-10T02:30:00Z") },
      rows: [makeRow("a", "Liên chi đoàn A", ["95", "5", "0", "100"], { rank: 1, titleCode: "top" })],
    }));
    expect(html).not.toContain("Quyết định của Hội đồng thi đua");
    expect(html).not.toContain("Chốt và công bố");
    expect(html).toContain("Mở lại để sửa điểm");
  });
});
