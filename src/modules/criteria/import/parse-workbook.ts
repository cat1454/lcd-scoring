import ExcelJS, { type Workbook, type Worksheet } from "exceljs";

import type { ScoringParams } from "@/modules/scoring";

import type { ImportIssue, ImportResult, ItemDraft } from "../types";
import { parseConfig, type SourceConfig } from "./parse-config";
import { parseBonuses, parseConditions, type SourceItem } from "./parse-items";
import { parseAwardTitles, parsePeriod } from "./parse-settings";

export const SHEETS = {
  conditions: "Bộ tiêu chí",
  bonuses: "Điểm thưởng",
  period: "Kỳ đánh giá",
  config: "Cấu hình chấm",
  awards: "Cấu hình xếp loại",
};
const DEDUCTION_CODE = /^TRU\d+$/;

/** Đọc và kiểm tra file bộ tiêu chí. Trả về mọi lỗi tìm được, không dừng ở lỗi đầu tiên. */
export async function parseCriteriaFile(content: ArrayBuffer): Promise<ImportResult> {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(content);
  } catch (error) {
    console.error("Không đọc được file bộ tiêu chí:", error);
    return { ok: false, issues: [{ sheet: "", message: "Không mở được file. Hãy dùng file Excel dạng .xlsx." }] };
  }
  return parseWorkbook(workbook);
}

function parseWorkbook(workbook: Workbook): ImportResult {
  const issues: ImportIssue[] = [];
  const sheets = Object.fromEntries(
    Object.entries(SHEETS).map(([key, name]) => [key, workbook.getWorksheet(name)]),
  ) as Record<keyof typeof SHEETS, Worksheet | undefined>;
  const { conditions, bonuses, period, config, awards } = sheets;
  if (!conditions || !bonuses || !period || !config || !awards) {
    const missing = Object.values(SHEETS).filter((name) => !workbook.getWorksheet(name));
    return { ok: false, issues: missing.map((sheet) => ({ sheet, message: "File thiếu sheet này." })) };
  }

  const { criteria, items: conditionItems } = parseConditions(conditions, issues);
  const { bonusCap, items: bonusItems } = parseBonuses(bonuses, issues);
  const periodDraft = parsePeriod(period, issues);
  const awardTitles = parseAwardTitles(awards, issues);
  const items = mergeItems([...conditionItems, ...bonusItems], config, issues);

  if (issues.length > 0 || !periodDraft || bonusCap === null) return { ok: false, issues };
  return { ok: true, draft: { period: periodDraft, bonusCap, criteria, items, awardTitles } };
}

/** Ghép phần chữ với phần cấu hình theo mã; mã phải khớp hai chiều và điểm tối đa phải bằng nhau. */
function mergeItems(sources: SourceItem[], configSheet: Worksheet, issues: ImportIssue[]): ItemDraft[] {
  const { configs, codes } = parseConfig(configSheet, issues);
  const seen = new Set<string>();

  const items = sources.flatMap((source) => {
    const report = (message: string) => issues.push({ sheet: source.sheet, row: source.row, message });
    if (seen.has(source.code)) report(`Mã ${source.code} bị lặp, kiểm tra lại số thứ tự.`);
    seen.add(source.code);
    if (!codes.has(source.code)) report(`Mã ${source.code} chưa có dòng nào ở sheet "${configSheet.name}".`);
    const config = configs.get(source.code);
    return config ? [mergeItem(source, config, configSheet.name, issues)] : [];
  });

  const deductions = [...configs.values()].filter(({ code }) => !seen.has(code)).flatMap((config) => {
    const deduction = toDeduction(config);
    if (!deduction) {
      issues.push({ sheet: configSheet.name, row: config.row, message: `Mã ${config.code} không khớp mục nào trong file.` });
    }
    return deduction ? [deduction] : [];
  });
  return [...items, ...deductions];
}

function mergeItem(source: SourceItem, config: SourceConfig, configSheet: string, issues: ImportIssue[]): ItemDraft {
  // Mã đánh theo vị trí: chèn hay đổi chỗ một dòng là cấu hình có thể ghép sang mục khác cùng mức điểm.
  if (normalizeSpaces(config.title) !== normalizeSpaces(source.title)) {
    issues.push({
      sheet: configSheet, row: config.row,
      message: `Nội dung của mã ${source.code} khác với dòng ${source.row} ở sheet "${source.sheet}". Kiểm tra cấu hình có đúng mục này không.`,
    });
  }
  const configured = maxPointsOf(config.scoringParams);
  if (source.maxPoints !== null && configured !== source.maxPoints) {
    const message =
      configured === null
        ? `Mã ${source.code} không phải mục trừ nên không dùng được kiểu VIOLATION_DEDUCTION.`
        : `Mã ${source.code} cấu hình tối đa ${configured} điểm nhưng sheet "${source.sheet}" ghi ${source.maxPoints} điểm.`;
    issues.push({ sheet: configSheet, row: config.row, message });
  }
  const { kind, code, sectionCode, title, maxPoints, scoringRuleText, resultRequirement, evidenceRequirement, externalUrl, note } = source;
  return {
    ...configOf(config),
    kind, code, sectionCode, title, maxPoints, scoringRuleText, resultRequirement, evidenceRequirement, externalUrl, note,
  };
}

function toDeduction(config: SourceConfig): ItemDraft | null {
  if (!DEDUCTION_CODE.test(config.code) || config.scoringParams.type !== "VIOLATION_DEDUCTION" || !config.title) return null;
  return {
    ...configOf(config),
    kind: "deduction", code: config.code, sectionCode: null, title: config.title, maxPoints: null,
    scoringRuleText: null, resultRequirement: null, evidenceRequirement: null, externalUrl: null, note: null,
  };
}

function configOf(config: SourceConfig) {
  const { scoringParams, dataSource, requiresDeclaration, requiredEvidence, reviewChecks, countsActivityOnce } = config;
  const { activityStartsOn, activityEndsOn } = config;
  return {
    scoringParams, dataSource, requiresDeclaration, requiredEvidence, reviewChecks, countsActivityOnce,
    activityStartsOn, activityEndsOn,
  };
}

function normalizeSpaces(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Điểm tối đa theo tham số chấm; null với mục trừ. Trùng cách tính của ràng buộc scoring_item_max_points. */
function maxPointsOf(params: ScoringParams): number | null {
  if (params.type === "VIOLATION_DEDUCTION") return null;
  return params.type === "PASS_FAIL" ? params.points : params.maxPoints;
}
