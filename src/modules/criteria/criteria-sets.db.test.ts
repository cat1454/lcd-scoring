import "dotenv/config";

import { readFile } from "node:fs/promises";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { listChanges } from "@/modules/audit";
import { createAccounts, createTestDatabase, type Database } from "@/prisma/test-database";

import * as criteriaSets from "./criteria-sets";
import { finalizeCriteriaSet, getFinalizeStatus, getLatestCriteriaSet } from "./criteria-sets";
import { parseCriteriaFile } from "./import/parse-workbook";
import type { CriteriaSetDraft } from "./types";

/** Chỉ chạy khi có TEST_DATABASE_URL (xem README). */
const adminUrl = process.env.TEST_DATABASE_URL;
const SETUP_TIMEOUT_MS = 60_000;
const FILE_NAME = "bo-tieu-chi.xlsx";

let db: Database;
let dropDatabase: (() => Promise<void>) | undefined;
let actorId: string;
let template: CriteriaSetDraft;
let year = 2100;
/** Mỗi test một năm học riêng, năm sau lớn hơn năm trước. */
let draft: CriteriaSetDraft;

beforeAll(async () => {
  if (!adminUrl) return;
  ({ db, drop: dropDatabase } = await createTestDatabase(adminUrl));
  actorId = await createAccounts(db);
  const content = await readFile("public/Bo_tieu_chi_LCD_2026-2027_kem_cau_hinh.xlsx");
  const result = await parseCriteriaFile(new Uint8Array(content).buffer);
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  template = result.draft;
}, SETUP_TIMEOUT_MS);

afterAll(() => dropDatabase?.(), SETUP_TIMEOUT_MS);

beforeEach(() => {
  if (!template) return;
  year += 1;
  draft = { ...template, period: { ...template.period, schoolYear: `${year}-${year + 1}` } };
});

const finalize = (change: Partial<criteriaSets.FinalizeInput> = {}) =>
  finalizeCriteriaSet(db, { draft, sourceFileName: FILE_NAME, actorId, reason: "", ...change });

async function findSets() {
  const period = await db.orm.public.EvaluationPeriod.where({ schoolYear: draft.period.schoolYear }).first();
  const sets = await db.orm.public.CriteriaSet.where({ periodId: period!.id }).orderBy((set) => set.version.asc()).all();
  return { period: period!, sets };
}

it("module chỉ có hàm chốt và đọc, không có sửa hay xóa bản đã chốt", () => {
  expect(Object.keys(criteriaSets).sort()).toEqual(["FinalizeError", "finalizeCriteriaSet", "getFinalizeStatus", "getLatestCriteriaSet"]);
});

describe.skipIf(!adminUrl)("chốt lần đầu", () => {
  it("lưu đủ bộ tiêu chí, đọc lại vẫn cộng ra 43 điều kiện, 180 điểm", async () => {
    expect(await finalize()).toEqual({ version: 1 });

    const latest = await getLatestCriteriaSet(db);
    expect(latest).toMatchObject({
      version: 1, sourceFileName: FILE_NAME, finalizedAt: expect.any(Date),
      summary: { conditionCount: 43, conditionPoints: 180, sectionCount: 18, bonusCap: 168, period: draft.period },
    });
    expect(latest!.summary.awardTitles).toEqual(draft.awardTitles);
  });

  it("mở kỳ nhận hồ sơ, hạn nộp tính đến hết ngày theo giờ Việt Nam", async () => {
    await finalize();

    expect((await findSets()).period).toMatchObject({
      term: "full_year", status: "collecting", submissionDeadline: new Date("2027-08-07T16:59:59.999Z"),
    });
  });

  it("lưu nguyên cấu hình của từng mục", async () => {
    await finalize();

    const { sets } = await findSets();
    const items = await db.orm.public.ScoringItem.where({ criteriaSetId: sets[0].id }).orderBy((item) => item.position.asc()).all();
    expect(items.map(({ code, scoringParams, requiredEvidence }) => ({ code, scoringParams, requiredEvidence }))).toEqual(
      draft.items.map(({ code, scoringParams, requiredEvidence }) => ({ code, scoringParams, requiredEvidence })),
    );
  });

  it("ghi nhật ký kèm người chốt và số tổng", async () => {
    await finalize();

    const { sets } = await findSets();
    expect(await listChanges(db, { entityType: "CriteriaSet", entityId: sets[0].id })).toMatchObject([
      {
        action: "criteria.finalize", oldValue: null, reason: "Chốt thang điểm lần đầu", actor: { id: actorId },
        newValue: { version: 1, sourceFileName: FILE_NAME, conditionCount: 43, conditionPoints: 180 },
      },
    ]);
  });
});

describe.skipIf(!adminUrl)("chốt lại", () => {
  it("tạo phiên bản mới, giữ nguyên phiên bản cũ và cập nhật ngày của kỳ", async () => {
    await finalize();
    const before = (await findSets()).sets[0];

    const period = { ...draft.period, submissionDeadline: "2027-08-10" };
    const result = await finalize({ draft: { ...draft, period, bonusCap: 100 }, reason: "Đoàn trường đổi trần thưởng" });

    const { sets, period: saved } = await findSets();
    expect(result).toEqual({ version: 2 });
    expect(sets[0]).toEqual(before);
    expect(saved.submissionDeadline).toEqual(new Date("2027-08-10T16:59:59.999Z"));
    expect(await listChanges(db, { entityType: "CriteriaSet", entityId: sets[1].id })).toMatchObject([
      {
        reason: "Đoàn trường đổi trần thưởng",
        oldValue: { version: 1, bonusCap: 168, period: { submissionDeadline: "2027-08-07" } },
        newValue: { version: 2, bonusCap: 100, period: { submissionDeadline: "2027-08-10" } },
      },
    ]);
  });

  it("phải có lý do", async () => {
    await finalize();
    await expect(finalize({ reason: " \n" })).rejects.toThrow("Nhập lý do chốt phiên bản mới.");
    expect((await findSets()).sets).toHaveLength(1);
  });

  it("bị chặn khi đã có LCĐ mở hồ sơ, và không đổi ngày của kỳ", async () => {
    const status = () => getFinalizeStatus(db, draft.period.schoolYear);
    expect(await status()).toEqual({ currentVersion: null, hasDossiers: false });
    await finalize();
    expect(await status()).toEqual({ currentVersion: 1, hasDossiers: false });
    const { period, sets } = await findSets();
    await db.orm.public.Dossier.create({ periodId: period.id, criteriaSetId: sets[0].id, unitId: "lcd-cntt" });
    expect(await status()).toEqual({ currentVersion: 1, hasDossiers: true });

    const changed = { ...draft, period: { ...draft.period, submissionDeadline: "2027-08-10" } };
    await expect(finalize({ draft: changed, reason: "Đổi hạn" })).rejects.toThrow("đã có Liên chi đoàn mở hồ sơ");
    expect(await findSets()).toEqual({ period, sets });
  });

});

describe.skipIf(!adminUrl)("chốt đồng thời hoặc gặp lỗi", () => {
  it("hai người chốt cùng lúc thì ra hai phiên bản nối nhau", async () => {
    await finalize();
    const results = await Promise.all([finalize({ reason: "Lần A" }), finalize({ reason: "Lần B" })]);
    expect(results.map(({ version }) => version).sort()).toEqual([2, 3]);
  });

  it("hai người cùng chốt lần đầu thì một người thắng, người kia được yêu cầu ghi lý do", async () => {
    const results = await Promise.allSettled([finalize(), finalize()]);
    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(results.find(({ status }) => status === "rejected")).toMatchObject({
      reason: { message: "Nhập lý do chốt phiên bản mới." },
    });
    expect((await findSets()).sets).toHaveLength(1);
  });

  it("lỗi giữa chừng thì không để lại gì", async () => {
    const broken = { ...draft, items: [...draft.items, draft.items[0]] };
    await expect(finalize({ draft: broken })).rejects.toThrow();
    expect(await db.orm.public.EvaluationPeriod.where({ schoolYear: draft.period.schoolYear }).first()).toBeNull();
  });
});
