import { readFile } from "node:fs/promises";

import { beforeAll, expect, it } from "vitest";

import type { ItemDraft } from "../types";
import { parseCriteriaFile } from "./parse-workbook";

const TEMPLATE = "public/Bo_tieu_chi_LCD_2026-2027_kem_cau_hinh.xlsx";

let items: ItemDraft[];

beforeAll(async () => {
  const result = await parseCriteriaFile(new Uint8Array(await readFile(TEMPLATE)).buffer);
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  items = result.draft.items;
});

/** Mọi trường cấu hình của một mục, trừ phần chữ đã so với file gốc ở parse-workbook.test.ts. */
const configOf = ({ code, maxPoints, scoringParams, ...item }: ItemDraft) => ({
  code, maxPoints, scoringParams,
  dataSource: item.dataSource, requiresDeclaration: item.requiresDeclaration, requiredEvidence: item.requiredEvidence,
  reviewChecks: item.reviewChecks, countsActivityOnce: item.countsActivityOnce,
  activityStartsOn: item.activityStartsOn, activityEndsOn: item.activityEndsOn,
});

it("cấu hình từng mục đúng như bản đã đối chiếu với phân tích yêu cầu mục 2, 3, 8", async () => {
  const table = `${items.map((item) => JSON.stringify(configOf(item))).join("\n")}\n`;
  await expect(table).toMatchFileSnapshot("template-config.snapshot.jsonl");
});

it("mọi mức điểm trong cấu hình đều có trong nguyên tắc chấm của file, trừ mức 0", () => {
  const mismatched = items.filter(({ kind }) => kind !== "deduction").flatMap(({ code, scoringParams, scoringRuleText }) => {
    const configured = JSON.stringify(scoringParams).matchAll(/"(?:points|first|second|third|consolation|pointsPerItem|individual|team)":(\d+)/g);
    const written = new Set([...scoringRuleText!.matchAll(/(\d+)/g)].map(([number]) => Number(number)));
    return [...configured].map(([, value]) => Number(value)).filter((value) => value > 0 && !written.has(value)).map((value) => `${code}: ${value}`);
  });
  expect(mismatched).toEqual([]);
});
