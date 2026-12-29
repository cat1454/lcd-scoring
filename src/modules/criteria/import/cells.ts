import type { Cell, CellValue, Worksheet } from "exceljs";

import type { ImportIssue } from "../types";

export interface TableRow {
  /** Số dòng như Excel hiện. */
  row: number;
  text: (header: string) => string;
  value: (header: string) => CellValue;
}

const DATE_TEXT = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const ISO_DATE_LENGTH = "yyyy-mm-dd".length;

/** Chữ trong ô, kể cả ô có định dạng, ô chứa link và ô công thức. Ô lỗi thì trống, readTable đã báo. */
export function textOf(value: CellValue): string {
  if (value === null || value === undefined || isBroken(value)) return "";
  if (value instanceof Date) return value.toISOString().slice(0, ISO_DATE_LENGTH);
  if (typeof value !== "object") return String(value).trim();
  if ("richText" in value) return value.richText.map(({ text }) => text).join("").trim();
  if ("hyperlink" in value) return textOf(value.text);
  if ("result" in value) return textOf(value.result);
  return "";
}

/**
 * Ô có lỗi công thức như #REF!, công thức chưa có kết quả, hoặc ngày ngoài khoảng hợp lệ.
 * ExcelJS đọc công thức ra chuỗi rỗng giống hệt công thức chưa tính, nên cả hai đều bị báo thay vì coi là ô trống.
 */
function isBroken(value: CellValue): boolean {
  if (value instanceof Date) return Number.isNaN(value.getTime());
  if (typeof value !== "object" || value === null) return false;
  if ("formula" in value || "sharedFormula" in value) return value.result === undefined || isBroken(value.result);
  return "error" in value;
}

/** Số trong ô; null khi ô trống hoặc không phải số. */
export function numberOf(value: CellValue): number | null {
  const text = textOf(value).replace(",", ".");
  const number = Number(text);
  return text !== "" && Number.isFinite(number) ? number : null;
}

/** Ngày dạng yyyy-mm-dd, từ ô kiểu ngày hoặc chữ dd/mm/yyyy; null khi không phải ngày có thật. */
export function dateOf(value: CellValue): string | null {
  if (typeof value === "object" && value !== null && "result" in value) return dateOf(value.result);
  const text = textOf(value);
  if (value instanceof Date) return text || null;
  const match = text.match(DATE_TEXT);
  if (!match) return null;
  const [, day, month, year] = match;
  const iso = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && textOf(date) === iso ? iso : null;
}

/** Các dòng chữ trong một ô, bỏ dòng trống. */
export function linesOf(text: string): string[] {
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

/** Đọc các dòng nằm dưới dòng tiêu đề, tìm cột theo tên. Thiếu cột thì ghi lỗi và trả về null. */
export function readTable(sheet: Worksheet, headers: string[], issues: ImportIssue[]): TableRow[] | null {
  const headerRow = findHeaderRow(sheet, headers);
  const columns = headerRow === null ? new Map<string, number>() : columnsOf(sheet, headerRow);
  const missing = headers.filter((header) => !columns.has(normalize(header)));
  if (headerRow === null || missing.length > 0) {
    issues.push({ sheet: sheet.name, row: headerRow ?? undefined, message: `Thiếu cột: ${missing.join("; ")}.` });
    return null;
  }

  const rows: TableRow[] = [];
  for (let row = headerRow + 1; row <= sheet.rowCount; row += 1) {
    const value = (header: string) => ownValue(sheet.getCell(row, columns.get(normalize(header))!));
    for (const header of headers.filter((name) => isBroken(value(name)))) {
      issues.push({ sheet: sheet.name, row, message: `Ô ở cột "${header}" bị lỗi hoặc có công thức không ra kết quả. Hãy ghi thẳng giá trị.` });
    }
    if (headers.some((header) => textOf(value(header)))) rows.push({ row, value, text: (header) => textOf(value(header)) });
  }
  return rows;
}

/** Dòng khớp nhiều tên cột nhất, để báo được đúng cột nào thiếu. */
function findHeaderRow(sheet: Worksheet, headers: string[]): number | null {
  let best = { row: 0, matches: 0 };
  for (let row = 1; row <= sheet.rowCount; row += 1) {
    const columns = columnsOf(sheet, row);
    const matches = headers.filter((header) => columns.has(normalize(header))).length;
    if (matches > best.matches) best = { row, matches };
  }
  return best.matches > 0 ? best.row : null;
}

function columnsOf(sheet: Worksheet, row: number): Map<string, number> {
  const columns = new Map<string, number>();
  sheet.getRow(row).eachCell((cell, column) => {
    const header = normalize(textOf(ownValue(cell)));
    if (header && !columns.has(header)) columns.set(header, column);
  });
  return columns;
}

/** Ô bị gộp chỉ tính giá trị một lần, ở ô đầu. */
function ownValue(cell: Cell): CellValue {
  return cell.isMerged && cell.master.address !== cell.address ? null : cell.value;
}

function normalize(header: string): string {
  return header.replace(/\s+/g, " ").trim().toLowerCase();
}
