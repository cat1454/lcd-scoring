import type { Worksheet } from "exceljs";

import type { AwardTitleDraft, ImportIssue, PeriodDraft } from "../types";
import { dateOf, linesOf, numberOf, readTable, type TableRow } from "./cells";

const PERIOD_COLUMNS = { name: "Mục", value: "Giá trị" };
const PERIOD_ROWS = {
  schoolYear: "Năm học",
  activityStartsOn: "Tính hoạt động từ ngày",
  activityEndsOn: "Tính hoạt động đến hết ngày",
  submissionDeadline: "Hạn nộp hồ sơ",
};
const SCHOOL_YEAR = /^(\d{4})\s*[-–]\s*(\d{4})$/;

const AWARD_COLUMNS = {
  code: "Mã",
  name: "Danh hiệu",
  minTotalScore: "Từ tổng điểm",
  quotaPercent: "Tỷ lệ suất tối đa (%)",
  tieBreakers: "Thứ tự xét khi đồng điểm",
};
const TIE_BREAKERS = ["criteria_score", "council"] as const;
const MAX_PERCENT = 100;

/** Đọc sheet "Kỳ đánh giá": mỗi dòng một mục. */
export function parsePeriod(sheet: Worksheet, issues: ImportIssue[]): PeriodDraft | null {
  const rows = readTable(sheet, Object.values(PERIOD_COLUMNS), issues);
  if (!rows) return null;

  const rowOf = (name: string) => rows.find((row) => row.text(PERIOD_COLUMNS.name) === name);
  for (const row of rows) {
    const name = row.text(PERIOD_COLUMNS.name);
    const first = rowOf(name)!;
    if (first !== row) issues.push({ sheet: sheet.name, row: row.row, message: `Mục "${name}" bị lặp, đã có ở dòng ${first.row}.` });
  }

  const read = <T>(name: string, convert: (row: TableRow) => T | null, expected: string): T | null => {
    const row = rowOf(name);
    const value = row ? convert(row) : null;
    if (value === null) issues.push({ sheet: sheet.name, row: row?.row, message: `Mục "${name}" phải là ${expected}.` });
    return value;
  };
  const readDate = (name: string) => read(name, (row) => dateOf(row.value(PERIOD_COLUMNS.value)), "ngày dạng dd/mm/yyyy");

  const schoolYear = read(PERIOD_ROWS.schoolYear, readSchoolYear, "hai năm liền nhau, ví dụ 2026-2027");
  const activityStartsOn = readDate(PERIOD_ROWS.activityStartsOn);
  const activityEndsOn = readDate(PERIOD_ROWS.activityEndsOn);
  const submissionDeadline = readDate(PERIOD_ROWS.submissionDeadline);
  if (!schoolYear || !activityStartsOn || !activityEndsOn || !submissionDeadline) return null;
  if (activityStartsOn > activityEndsOn) {
    const row = rowOf(PERIOD_ROWS.activityEndsOn)?.row;
    issues.push({ sheet: sheet.name, row, message: "Ngày bắt đầu tính hoạt động phải trước hoặc bằng ngày kết thúc." });
  }
  if (submissionDeadline < activityStartsOn) {
    const row = rowOf(PERIOD_ROWS.submissionDeadline)?.row;
    issues.push({ sheet: sheet.name, row, message: "Hạn nộp hồ sơ không được trước ngày bắt đầu tính hoạt động." });
  }
  return { schoolYear, activityStartsOn, activityEndsOn, submissionDeadline };
}

function readSchoolYear(row: TableRow): string | null {
  const [, start, end] = row.text(PERIOD_COLUMNS.value).match(SCHOOL_YEAR) ?? [];
  return start && Number(end) === Number(start) + 1 ? `${start}-${end}` : null;
}

/** Đọc sheet "Cấu hình xếp loại"; dòng đầu là danh hiệu cao nhất. */
export function parseAwardTitles(sheet: Worksheet, issues: ImportIssue[]): AwardTitleDraft[] {
  const rows = readTable(sheet, Object.values(AWARD_COLUMNS), issues);
  if (rows?.length === 0) issues.push({ sheet: sheet.name, message: "Chưa có danh hiệu nào." });
  const codes = new Set<string>();

  return (rows ?? []).map((row, index) => {
    const report = (message: string) => issues.push({ sheet: sheet.name, row: row.row, message });
    const code = row.text(AWARD_COLUMNS.code);
    const name = row.text(AWARD_COLUMNS.name);
    if (!code || !name) report(`Cột "${AWARD_COLUMNS.code}" và "${AWARD_COLUMNS.name}" không được để trống.`);
    if (codes.has(code)) report(`Mã ${code} bị lặp.`);
    codes.add(code);

    const quotaPercent = readOptionalNumber(row, AWARD_COLUMNS.quotaPercent, report);
    if (quotaPercent !== null && (quotaPercent <= 0 || quotaPercent > MAX_PERCENT)) {
      report(`Cột "${AWARD_COLUMNS.quotaPercent}" phải lớn hơn 0 và không quá ${MAX_PERCENT}.`);
    }
    return {
      code, name, position: index + 1, quotaPercent,
      minTotalScore: readOptionalNumber(row, AWARD_COLUMNS.minTotalScore, report),
      tieBreakers: readTieBreakers(row, report),
    };
  });
}

function readOptionalNumber(row: TableRow, header: string, report: (message: string) => void): number | null {
  const number = numberOf(row.value(header));
  if (number === null && row.text(header)) report(`Cột "${header}" phải là số hoặc để trống.`);
  return number;
}

function readTieBreakers(row: TableRow, report: (message: string) => void): AwardTitleDraft["tieBreakers"] {
  return linesOf(row.text(AWARD_COLUMNS.tieBreakers)).flatMap((line) => {
    const tieBreaker = TIE_BREAKERS.find((candidate) => candidate === line);
    if (!tieBreaker) report(`Cột "${AWARD_COLUMNS.tieBreakers}" chỉ nhận: ${TIE_BREAKERS.join(", ")}.`);
    return tieBreaker ? [tieBreaker] : [];
  });
}
