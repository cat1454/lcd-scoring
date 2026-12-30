import type { Worksheet } from "exceljs";

import type { CriterionDraft, ImportIssue, ItemText, SectionDraft } from "../types";
import { numberOf, readTable, textOf, type TableRow } from "./cells";

/** Chữ của một mục kèm vị trí trong file, để báo lỗi đúng dòng. */
export interface SourceItem extends ItemText {
  sheet: string;
  row: number;
}

const CONDITION_COLUMNS = {
  group: "Nội dung đánh giá",
  title: "Điều kiện chấm điểm",
  maxPoints: "Điểm cao nhất",
  resultRequirement: "Yêu cầu trong đánh giá kết quả thực hiện",
  evidenceRequirement: "Yêu cầu minh chứng hình ảnh, đường link",
  scoringRuleText: "Nguyên tắc chấm điểm",
  note: "Ghi chú",
};
const BONUS_COLUMNS = {
  title: "Nội dung",
  maxPoints: "Điểm tối đa",
  evidenceRequirement: "Minh Chứng",
  scoringRuleText: "Nguyên tắc chấm",
};

const CRITERION = /^Tiêu chí\s+(\d+)\s*:\s*([\s\S]+)$/i;
const SECTION = /^Nội dung\s+(\d+)\s*:\s*([\s\S]+)$/i;
const CONDITION = /^(\d+)\.\s*([\s\S]+)$/;
const TOTAL_ROW = /^TỔNG ĐIỂM/i;
const BONUS_CAP = /Điểm thưởng không quá\s+(\d+)\s+điểm/i;

export interface ConditionSheet {
  criteria: CriterionDraft[];
  items: SourceItem[];
}

/** Đọc sheet "Bộ tiêu chí": cây Tiêu chí, Nội dung và các điều kiện. */
export function parseConditions(sheet: Worksheet, issues: ImportIssue[]): ConditionSheet {
  const criteria: CriterionDraft[] = [];
  const items: SourceItem[] = [];
  let isAfterTotal = false;

  for (const row of readTable(sheet, Object.values(CONDITION_COLUMNS), issues) ?? []) {
    const report = (message: string) => issues.push({ sheet: sheet.name, row: row.row, message });
    const title = row.text(CONDITION_COLUMNS.title);
    if (TOTAL_ROW.test(title)) {
      checkTotal(row, items, report);
      isAfterTotal = true;
      continue;
    }
    if (isAfterTotal) {
      if (title || row.text(CONDITION_COLUMNS.maxPoints)) report("Dòng này nằm sau dòng tổng nên không được tính.");
      continue;
    }
    readGroup(row.text(CONDITION_COLUMNS.group), criteria, report);
    if (title) {
      const item = readCondition(sheet.name, row, criteria.at(-1)?.sections.at(-1), report);
      if (item) items.push(item);
    } else if (row.text(CONDITION_COLUMNS.maxPoints)) {
      report(`Có điểm nhưng thiếu cột "${CONDITION_COLUMNS.title}".`);
    }
  }

  reportEmptyGroups(sheet.name, criteria, items, issues);
  return { criteria, items };
}

function readGroup(text: string, criteria: CriterionDraft[], report: (message: string) => void): void {
  if (!text) return;
  const criterion = text.match(CRITERION);
  if (criterion) {
    const [, number, title] = criterion;
    const code = `TC${number}`;
    if (criteria.some((other) => other.code === code)) report(`Tiêu chí ${number} bị lặp số thứ tự.`);
    criteria.push({ code, position: criteria.length + 1, title: title.trim(), sections: [] });
    return;
  }
  const section = text.match(SECTION);
  const parent = criteria.at(-1);
  if (!section) return report(`Cột "${CONDITION_COLUMNS.group}" phải bắt đầu bằng "Tiêu chí <số>:" hoặc "Nội dung <số>:".`);
  if (!parent) return report("Nội dung này không nằm dưới tiêu chí nào.");
  const [, number, title] = section;
  const code = `${parent.code}.ND${number}`;
  if (parent.sections.some((other) => other.code === code)) report(`Nội dung ${number} bị lặp số thứ tự.`);
  parent.sections.push({
    code, position: parent.sections.length + 1, title: title.trim(),
  });
}

function readCondition(
  sheet: string,
  row: TableRow,
  section: SectionDraft | undefined,
  report: (message: string) => void,
): SourceItem | null {
  const match = row.text(CONDITION_COLUMNS.title).match(CONDITION);
  if (!match) report('Điều kiện phải bắt đầu bằng số thứ tự, ví dụ "1. ...".');
  if (!section) report("Điều kiện này không nằm dưới nội dung đánh giá nào.");
  const maxPoints = readMaxPoints(row, CONDITION_COLUMNS.maxPoints, report);
  if (!match || !section || maxPoints === null) return null;

  const note = row.text(CONDITION_COLUMNS.note);
  const isLink = /^https?:\/\/\S+$/.test(note);
  return {
    sheet,
    row: row.row,
    kind: "condition",
    // Số thứ tự nội dung chạy suốt cả file nên mã rút gọn "6.3" là duy nhất.
    code: `${section.code}.${match[1]}`,
    sectionCode: section.code,
    title: match[2].trim(),
    maxPoints,
    scoringRuleText: row.text(CONDITION_COLUMNS.scoringRuleText) || null,
    resultRequirement: row.text(CONDITION_COLUMNS.resultRequirement) || null,
    evidenceRequirement: row.text(CONDITION_COLUMNS.evidenceRequirement) || null,
    externalUrl: isLink ? note : null,
    note: isLink ? null : note || null,
  };
}

function checkTotal(row: TableRow, items: SourceItem[], report: (message: string) => void): void {
  const written = numberOf(row.value(CONDITION_COLUMNS.maxPoints));
  const total = items.reduce((sum, { maxPoints }) => sum + (maxPoints ?? 0), 0);
  if (written !== null && written !== total) {
    report(`Dòng tổng ghi ${written} điểm nhưng cộng các điều kiện đọc được ra ${total} điểm.`);
  }
}

function reportEmptyGroups(
  sheet: string,
  criteria: CriterionDraft[],
  items: SourceItem[],
  issues: ImportIssue[],
): void {
  if (criteria.length === 0) issues.push({ sheet, message: "Không tìm thấy tiêu chí nào." });
  for (const { code, sections } of criteria) {
    if (sections.length === 0) issues.push({ sheet, message: `Tiêu chí ${code} chưa có nội dung đánh giá.` });
    for (const section of sections) {
      if (!items.some(({ sectionCode }) => sectionCode === section.code)) {
        issues.push({ sheet, message: `Nội dung ${section.code} chưa có điều kiện đọc được.` });
      }
    }
  }
}

/** Đọc sheet "Điểm thưởng": trần chung và các mục thưởng, đánh mã DT1, DT2... theo thứ tự trong file. */
export function parseBonuses(sheet: Worksheet, issues: ImportIssue[]): { bonusCap: number | null; items: SourceItem[] } {
  const items: SourceItem[] = [];
  for (const row of readTable(sheet, Object.values(BONUS_COLUMNS), issues) ?? []) {
    const title = row.text(BONUS_COLUMNS.title);
    const scoringRuleText = row.text(BONUS_COLUMNS.scoringRuleText);
    const isHeading = !row.text(BONUS_COLUMNS.maxPoints) && !scoringRuleText;
    if (TOTAL_ROW.test(scoringRuleText) || (title && isHeading)) continue;

    const report = (message: string) => issues.push({ sheet: sheet.name, row: row.row, message });
    if (!title) report(`Thiếu cột "${BONUS_COLUMNS.title}".`);
    const maxPoints = readMaxPoints(row, BONUS_COLUMNS.maxPoints, report);
    items.push({
      sheet: sheet.name,
      row: row.row,
      kind: "bonus",
      code: `DT${items.length + 1}`,
      sectionCode: null,
      title,
      maxPoints,
      scoringRuleText: scoringRuleText || null,
      resultRequirement: null,
      evidenceRequirement: row.text(BONUS_COLUMNS.evidenceRequirement) || null,
      externalUrl: null,
      note: null,
    });
  }
  return { bonusCap: readBonusCap(sheet, issues), items };
}

function readBonusCap(sheet: Worksheet, issues: ImportIssue[]): number | null {
  for (let row = 1; row <= sheet.rowCount; row += 1) {
    for (let column = 1; column <= sheet.columnCount; column += 1) {
      const match = textOf(sheet.getCell(row, column).value).match(BONUS_CAP);
      if (match) return Number(match[1]);
    }
  }
  issues.push({ sheet: sheet.name, message: 'Không tìm thấy dòng "Điểm thưởng không quá ... điểm".' });
  return null;
}

function readMaxPoints(row: TableRow, header: string, report: (message: string) => void): number | null {
  const maxPoints = numberOf(row.value(header));
  if (maxPoints !== null && maxPoints > 0) return maxPoints;
  report(`Cột "${header}" phải là số lớn hơn 0.`);
  return null;
}
