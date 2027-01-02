import type { Worksheet } from "exceljs";

import { checkScoringParamsWarnings, type ScoringParams, validateScoringParams } from "@/modules/scoring";

import { EVIDENCE_TYPES } from "../evidence-types";
import type { DataSource, ImportIssue, ItemConfig } from "../types";
import { dateOf, linesOf, readTable, textOf, type TableRow } from "./cells";

/** Cấu hình của một mục kèm vị trí trong file. */
export interface SourceConfig extends ItemConfig {
  code: string;
  /** Tên mục, để đối chiếu với sheet khác; với mục trừ thì đây là nơi duy nhất ghi tên. */
  title: string;
  row: number;
}

const COLUMNS = {
  code: "Mã",
  title: "Nội dung",
  type: "Kiểu chấm",
  params: "Tham số",
  source: "Nguồn dữ liệu",
  declares: "LCĐ kê khai",
  evidence: "Loại minh chứng",
  checks: "Kiểm tay",
  once: "Hoạt động chỉ tính một lần",
  startsOn: "Từ ngày",
  endsOn: "Đến hết ngày",
};
const DATA_SOURCES: readonly DataSource[] = [
  "unit_declaration", "external_sheet", "mobilization_log", "contest_organizer", "external_system",
];
const YES_NO = new Map([["có", true], ["không", false]]);

type Report = (message: string) => void;

/** Đọc sheet "Cấu hình chấm". Dòng có lỗi được báo và không nằm trong kết quả. */
export function parseConfig(sheet: Worksheet, issues: ImportIssue[]) {
  const configs = new Map<string, SourceConfig>();
  /** Mọi mã có mặt trong sheet, kể cả dòng lỗi, để không báo thêm là thiếu cấu hình. */
  const codes = new Set<string>();

  for (const row of readTable(sheet, Object.values(COLUMNS), issues) ?? []) {
    const report: Report = (message) => issues.push({ sheet: sheet.name, row: row.row, message });
    const code = row.text(COLUMNS.code);
    if (!code) report(`Thiếu cột "${COLUMNS.code}".`);
    else if (codes.has(code)) report(`Mã ${code} bị lặp.`);
    codes.add(code);
    const config = readConfig(row, report);
    if (config) configs.set(code, { code, title: row.text(COLUMNS.title), row: row.row, ...config });
  }
  return { configs, codes };
}

function readConfig(row: TableRow, report: Report): ItemConfig | null {
  const scoringParams = readParams(row, report);
  const dataSource = DATA_SOURCES.find((source) => source === row.text(COLUMNS.source));
  if (!dataSource) report(`Cột "${COLUMNS.source}" phải là một trong: ${DATA_SOURCES.join(", ")}.`);
  const requiresDeclaration = readYesNo(row, COLUMNS.declares, report);
  const countsActivityOnce = readYesNo(row, COLUMNS.once, report);
  const requiredEvidence = linesOf(row.text(COLUMNS.evidence));
  reportUnknownEvidence(requiredEvidence, `Cột "${COLUMNS.evidence}"`, report);
  const activityStartsOn = readDate(row, COLUMNS.startsOn, report);
  const activityEndsOn = readDate(row, COLUMNS.endsOn, report);
  if (activityStartsOn && activityEndsOn && activityStartsOn > activityEndsOn) {
    report(`"${COLUMNS.startsOn}" phải trước hoặc bằng "${COLUMNS.endsOn}".`);
  }

  if (!scoringParams || !dataSource || requiresDeclaration === undefined || countsActivityOnce === undefined) return null;
  return {
    scoringParams, dataSource, requiresDeclaration, requiredEvidence, countsActivityOnce, activityStartsOn, activityEndsOn,
    reviewChecks: linesOf(row.text(COLUMNS.checks)),
  };
}

function readParams(row: TableRow, report: Report): ScoringParams | null {
  const params = parseJsonObject(row.text(COLUMNS.params));
  if (!params) {
    report(`Cột "${COLUMNS.params}" phải là JSON dạng {"points": 3}.`);
    return null;
  }
  const result = validateScoringParams({ ...params, type: row.text(COLUMNS.type) });
  if (!result.valid) {
    reportParamIssues(result.errors, report);
    return null;
  }
  reportParamIssues(checkScoringParamsWarnings(result.data), report);
  if (result.data.type === "PARTICIPATION_MODE") {
    for (const [mode, { evidence }] of Object.entries(result.data.modes)) {
      reportUnknownEvidence(evidence, `Hình thức "${mode}"`, report);
    }
  }
  return result.data;
}

function reportParamIssues(issues: readonly { path: string; message: string }[], report: Report): void {
  for (const { path, message } of issues) report(`Tham số chấm${path ? ` "${path}"` : ""}: ${message}`);
}

function parseJsonObject(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === "object" && value !== null && !Array.isArray(value) ? { ...value } : null;
  } catch {
    // JSON sai cú pháp: nơi gọi báo lỗi kèm số dòng.
    return null;
  }
}

function reportUnknownEvidence(codes: string[], place: string, report: Report): void {
  const unknown = codes.filter((code) => !Object.hasOwn(EVIDENCE_TYPES, code));
  if (unknown.length > 0) {
    report(`${place} có loại minh chứng không có trong danh mục: ${unknown.join(", ")}.`);
  }
}

function readYesNo(row: TableRow, header: string, report: Report): boolean | undefined {
  const answer = YES_NO.get(row.text(header).toLowerCase());
  if (answer === undefined) report(`Cột "${header}" phải ghi Có hoặc Không.`);
  return answer;
}

function readDate(row: TableRow, header: string, report: Report): string | null {
  const value = row.value(header);
  const date = dateOf(value);
  if (!date && textOf(value)) report(`Cột "${header}" phải là ngày dạng dd/mm/yyyy.`);
  return date;
}
