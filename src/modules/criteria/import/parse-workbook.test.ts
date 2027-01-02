import { readFile } from "node:fs/promises";

import ExcelJS, { type CellValue, type Workbook } from "exceljs";
import { describe, expect, it } from "vitest";

import { summarize } from "../summary";
import type { CriteriaSetDraft, ImportIssue } from "../types";
import { parseCriteriaFile } from "./parse-workbook";

const TEMPLATE = "public/Bo_tieu_chi_LCD_2026-2027_kem_cau_hinh.xlsx";
const ORIGINAL = "docs/bo-tieu-chi/Bo_tieu_chi_LCD_2026-2027_ban_da_chot.xlsx";

const COUNT_OVERLAP = JSON.stringify({ maxPoints: 5, tiers: [{ from: 5, points: 5 }, { from: 1, to: 6, points: 2 }] });
const COUNT_GAP = JSON.stringify({ maxPoints: 5, tiers: [{ from: 6, points: 5 }, { from: 2, to: 5, points: 2 }] });
const COUNT_EMPTY_INTEGER_TIER = JSON.stringify({
  maxPoints: 5,
  tiers: [{ from: 6, points: 5 }, { from: 5, includeFrom: false, to: 6, points: 3 }, { from: 0, to: 5, points: 0 }],
});
const COUNT_UNREACHABLE_MAX = JSON.stringify({ maxPoints: 5, tiers: [{ from: 5, points: 4 }, { from: 0, to: 5, points: 0 }] });

/** Đọc file mẫu sau khi sửa vài chỗ. */
async function parseTemplate(change: (workbook: Workbook) => void = () => {}) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(TEMPLATE);
  change(workbook);
  return parseCriteriaFile(new Uint8Array(await workbook.xlsx.writeBuffer()).buffer);
}

async function parseOk(): Promise<CriteriaSetDraft> {
  const result = await parseTemplate();
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.draft;
}

async function issuesAfter(sheet: string, cells: Record<string, CellValue>): Promise<ImportIssue[]> {
  const result = await parseTemplate((workbook) => {
    for (const [address, value] of Object.entries(cells)) workbook.getWorksheet(sheet)!.getCell(address).value = value;
  });
  return result.ok ? [] : result.issues;
}

describe("file bộ tiêu chí 2026–2027 kèm cấu hình", () => {
  it("tự cộng ra 43 điều kiện, 180 điểm và đúng số của từng tiêu chí", async () => {
    const summary = summarize(await parseOk());

    expect(summary).toMatchObject({ sectionCount: 18, conditionCount: 43, conditionPoints: 180, bonusCap: 168 });
    expect(summary.criteria.map(({ conditionCount, points }) => [conditionCount, points])).toEqual([
      [10, 32], [9, 52], [6, 21], [1, 4], [11, 45], [1, 3], [5, 23],
    ]);
  });

  it("có 14 mục thưởng cộng trần đúng 168 điểm và một mục trừ", async () => {
    const { items } = await parseOk();
    const bonuses = items.filter(({ kind }) => kind === "bonus");

    expect(bonuses).toHaveLength(14);
    expect(bonuses.reduce((sum, { maxPoints }) => sum + maxPoints!, 0)).toBe(168);
    expect(items.filter(({ kind }) => kind === "deduction")).toMatchObject([
      { code: "TRU1", maxPoints: null, scoringParams: { type: "VIOLATION_DEDUCTION", pointsPerViolation: 2 } },
    ]);
  });

});

describe("nội dung từng mục trong file mẫu", () => {
  it("đúng các điều kiện LCĐ không kê khai", async () => {
    const { items } = await parseOk();
    const schoolOnly = items.filter(({ kind, requiresDeclaration }) => kind === "condition" && !requiresDeclaration);

    expect(schoolOnly.map(({ code }) => code.split(".ND")[1])).toEqual([
      "2.2", "7.1", "8.2", "8.3", "13.1", "14.1", "14.2", "14.3", "14.4", "14.5", "15.1", "17.1",
    ]);
  });

  it("giữ nguyên văn, link sheet ngoài và khung ngày riêng", async () => {
    const { period, items } = await parseOk();
    const find = (code: string) => items.find((item) => item.code === code);

    expect(period).toEqual({
      schoolYear: "2026-2027", activityStartsOn: "2026-09-01", activityEndsOn: "2027-07-31", submissionDeadline: "2027-08-07",
    });
    expect(find("TC1.ND1.1")).toMatchObject({
      externalUrl: expect.stringMatching(/^https:\/\/docs\.google\.com\//), note: null,
      scoringRuleText: expect.stringContaining("Đủ từ 05 bài: 5 điểm."), requiredEvidence: ["fanpage_link"],
    });
    expect(find("TC1.ND3.2")).toMatchObject({ activityStartsOn: "2027-07-20", activityEndsOn: "2027-07-27" });
    expect(find("TC5.ND14.6")).toMatchObject({ externalUrl: null, note: expect.stringContaining("BK UNION HUB") });
  });

  it("phần chữ giống hệt file gốc Đoàn trường đã chốt", async () => {
    const [original, template] = await Promise.all([ORIGINAL, TEMPLATE].map(async (path) => {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(new Uint8Array(await readFile(path)).buffer);
      return workbook;
    }));

    for (const { name } of original.worksheets) {
      const copy = template.getWorksheet(name)!;
      original.getWorksheet(name)!.eachRow((row) =>
        row.eachCell((cell) => expect(copy.getCell(cell.address).text).toBe(cell.text)),
      );
    }
  });
});

const checkIssue = async (_name: string, sheet: string, cells: object, row: number, message: string) => {
  expect(await issuesAfter(sheet, cells as Record<string, CellValue>)).toContainEqual({
    sheet, row, message: expect.stringContaining(message),
  });
};

describe("file sai báo rõ dòng và lý do", () => {
  it.each([
    ["điểm không phải số", "Bộ tiêu chí", { C6: "năm" }, 6, 'Cột "Điểm cao nhất" phải là số lớn hơn 0.'],
    ["có điểm nhưng thiếu điều kiện", "Bộ tiêu chí", { B9: null }, 9, 'thiếu cột "Điều kiện chấm điểm"'],
    ["điều kiện thiếu số thứ tự", "Bộ tiêu chí", { B9: "Chia sẻ bài" }, 9, "Điều kiện phải bắt đầu bằng số thứ tự"],
    ["tiêu chí bị lặp số", "Bộ tiêu chí", { A17: "Tiêu chí 1: Phong trào" }, 17, "Tiêu chí 1 bị lặp số thứ tự."],
    ["nội dung bị lặp số", "Bộ tiêu chí", { A8: "Nội dung 1: Chính trị" }, 8, "Nội dung 1 bị lặp số thứ tự."],
    ["điều kiện nằm sau dòng tổng", "Bộ tiêu chí", { B59: "1. Thêm mới", C59: 3 }, 59, "nằm sau dòng tổng"],
    ["số thứ tự bị lặp", "Bộ tiêu chí", { B9: "1. Chia sẻ bài" }, 9, "Mã TC1.ND2.1 bị lặp"],
    ["nhóm sai cách ghi", "Bộ tiêu chí", { A8: "Phần 2" }, 8, "phải bắt đầu bằng"],
    ["dòng tổng lệch", "Bộ tiêu chí", { C58: 167 }, 58, "Dòng tổng ghi 167 điểm nhưng cộng các điều kiện đọc được ra 180 điểm."],
  ])("bộ tiêu chí: %s", checkIssue);

  it.each([
    ["tham số không phải JSON", "Cấu hình chấm", { D2: "5 điểm" }, 2, "phải là JSON"],
    ["kiểu chấm lạ", "Cấu hình chấm", { C2: "KIEU_LA" }, 2, "Tham số chấm"],
    ["nguồn dữ liệu lạ", "Cấu hình chấm", { E2: "zalo" }, 2, 'Cột "Nguồn dữ liệu" phải là một trong'],
    ["không ghi Có hoặc Không", "Cấu hình chấm", { F2: "x" }, 2, "phải ghi Có hoặc Không"],
    ["loại minh chứng lạ", "Cấu hình chấm", { G2: "anh_chup" }, 2, "không có trong danh mục: anh_chup"],
    ["điểm tối đa lệch", "Cấu hình chấm", { D44: '{"points": 4}', C44: "PASS_FAIL" }, 44, "cấu hình tối đa 4 điểm"],
    ["mã không khớp mục nào", "Cấu hình chấm", { A59: "TC9.ND9.9" }, 59, "không khớp mục nào"],
    ["ô lỗi công thức", "Cấu hình chấm", { G2: { error: "#REF!" } }, 2, 'Ô ở cột "Loại minh chứng" bị lỗi'],
    ["công thức ra lỗi", "Cấu hình chấm", { H2: { formula: "A0", result: { error: "#REF!" } } }, 2, 'Ô ở cột "Kiểm tay" bị lỗi'],
    ["công thức chưa được tính", "Cấu hình chấm", { G2: { formula: '"fanpage_link"' } }, 2, 'Ô ở cột "Loại minh chứng" bị lỗi hoặc có công thức không ra kết quả'],
    ["mục của kỳ bị lặp", "Kỳ đánh giá", { A6: "Hạn nộp hồ sơ", B6: "01/01/2027" }, 6, "bị lặp, đã có ở dòng 5"],
    ["ngày bắt đầu sau ngày kết thúc", "Kỳ đánh giá", { B3: "01/08/2027" }, 4, "Ngày bắt đầu tính hoạt động phải"],
    ["bậc chồng nhau", "Cấu hình chấm", { D2: COUNT_OVERLAP }, 2, 'Tham số chấm "tiers": Bảng bậc bị chồng nhau tại mốc 5.'],
    ["bậc hở", "Cấu hình chấm", { D2: COUNT_GAP }, 2, 'Tham số chấm "tiers": Bảng bậc bị hở tại mốc 5.'],
    ["trần cao hơn điểm cao nhất đạt được", "Cấu hình chấm", { D2: COUNT_UNREACHABLE_MAX }, 2, 'Tham số chấm "maxPoints": Điểm trần (5) cao hơn điểm cao nhất có thể đạt (4).'],
    ["tên mục khác cấu hình", "Cấu hình chấm", { B2: "Viết bài" }, 2, "Nội dung của mã TC1.ND1.1 khác với dòng 6"],
    ["hạn nộp trước khi kỳ bắt đầu", "Kỳ đánh giá", { B5: "01/08/2026" }, 5, "Hạn nộp hồ sơ không được trước"],
    ["ngày ngoài khoảng", "Kỳ đánh giá", { B3: "45/13/2026" }, 3, "phải là ngày dạng dd/mm/yyyy"],
    ["ngày không có thật", "Cấu hình chấm", { J2: "31/02/2027" }, 2, "phải là ngày dạng dd/mm/yyyy"],
    ["năm học không liền nhau", "Kỳ đánh giá", { B2: "2026-2028" }, 2, "hai năm liền nhau"],
    ["tỷ lệ suất quá 100", "Cấu hình xếp loại", { D2: 120 }, 2, "không quá 100"],
    ["cách xét đồng điểm lạ", "Cấu hình xếp loại", { E2: "bốc thăm" }, 2, "chỉ nhận: criteria_score, council"],
  ])("cấu hình: %s", checkIssue);
});

describe("file sai ở nhiều chỗ hoặc khó nhận ra", () => {
  it("đổi chỗ hai mục thưởng cùng mức trần thì báo, không ghép nhầm cấu hình", async () => {
    const result = await parseTemplate((workbook) => {
      const sheet = workbook.getWorksheet("Điểm thưởng")!;
      const [first, second] = [sheet.getCell("B9").value, sheet.getCell("B10").value];
      sheet.getCell("B9").value = second;
      sheet.getCell("B10").value = first;
    });
    expect(result).toMatchObject({
      ok: false, issues: ["DT5", "DT6"].map((code) => ({ message: expect.stringContaining(`Nội dung của mã ${code} khác`) })),
    });
  });

  it("công thức đã có kết quả thì đọc như giá trị thường", async () => {
    const result = await parseTemplate((workbook) => {
      const cell = workbook.getWorksheet("Cấu hình chấm")!.getCell("J6");
      cell.value = { formula: "DATE(2027,7,21)", result: new Date("2027-07-21T00:00:00Z") };
    });
    expect(result.ok && result.draft.items.find(({ code }) => code === "TC1.ND3.2")).toMatchObject({ activityStartsOn: "2027-07-21" });
  });

  it("ô định dạng ngày nhưng số quá lớn thì báo đúng dòng, không làm sập", async () => {
    const issues = await issuesAfter("Kỳ đánh giá", { B3: new Date(NaN) });
    expect(issues).toContainEqual({ sheet: "Kỳ đánh giá", row: 3, message: 'Ô ở cột "Giá trị" bị lỗi hoặc có công thức không ra kết quả. Hãy ghi thẳng giá trị.' });
  });

  it("báo mọi lỗi trong một lần, không dừng ở lỗi đầu tiên", async () => {
    const issues = await issuesAfter("Cấu hình chấm", { E2: "zalo", F3: "x" });
    expect(issues.map(({ row }) => row)).toEqual([2, 3]);
  });

  it("COUNT_TIERS có bậc không chứa số nguyên nào thì chỉ báo hở ở mốc 5, không báo chồng", async () => {
    expect(await issuesAfter("Cấu hình chấm", { D2: COUNT_EMPTY_INTEGER_TIER })).toEqual([
      { sheet: "Cấu hình chấm", row: 2, message: 'Tham số chấm "tiers": Bảng bậc bị hở tại mốc 5.' },
    ]);
  });
});

describe("file sai cấu trúc", () => {
  it("điều kiện chưa có dòng cấu hình", async () => {
    const issues = await issuesAfter("Cấu hình chấm", { A2: "TRU2" });
    expect(issues).toContainEqual({
      sheet: "Bộ tiêu chí", row: 6, message: 'Mã TC1.ND1.1 chưa có dòng nào ở sheet "Cấu hình chấm".',
    });
  });

  it("thiếu cột", async () => {
    const issues = await issuesAfter("Bộ tiêu chí", { C4: "Điểm" });
    expect(issues).toContainEqual({ sheet: "Bộ tiêu chí", row: 4, message: "Thiếu cột: Điểm cao nhất." });
  });

  it("file gốc chưa có cấu hình thì báo từng sheet còn thiếu", async () => {
    const result = await parseCriteriaFile(new Uint8Array(await readFile(ORIGINAL)).buffer);
    expect(result).toEqual({
      ok: false,
      issues: ["Kỳ đánh giá", "Cấu hình chấm", "Cấu hình xếp loại"].map((sheet) => ({ sheet, message: "File thiếu sheet này." })),
    });
  });

  it("không phải file Excel", async () => {
    const result = await parseCriteriaFile(new TextEncoder().encode("không phải Excel").buffer);
    expect(result).toEqual({ ok: false, issues: [{ sheet: "", message: expect.stringContaining(".xlsx") }] });
  });
});
