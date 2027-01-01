import { describe, expect, it, vi } from "vitest";

import { createCondition } from "../test-data";
import type { Condition, ItemReview } from "../types";
import { createReturn } from "./test-data";

const getDossierContents = vi.fn();
vi.mock("../queries", () => ({ getDossierContents }));
const { countPendingSupplements, getFeedback } = await import("./queries");

const RETURNED: Partial<Condition> = { status: "needs_supplement" };
const condition = createCondition(RETURNED);
const quiet = createCondition({ code: "TC1.ND2.2" });
const bonus = createCondition({ ...RETURNED, code: "DT4", kind: "bonus", number: "4" });
const SENDINGS = [{ round: 1, submittedAt: new Date("2026-12-18T02:00:00Z") }];

function contentsOf(items: Condition[]) {
  const review: ItemReview = { feedbacks: [createReturn()], sentAt: SENDINGS[0].submittedAt };
  return {
    criteria: [{ code: "TC1", number: 1, title: "", sections: [{ code: "TC1.ND2", number: 2, title: "", conditions: [condition, quiet] }] }],
    bonus: { items: [bonus], cap: 168 },
    reviews: new Map(items.map(({ code }) => [code, review])),
    sendings: SENDINGS,
  };
}

describe("getFeedback", () => {
  it("lấy cả điều kiện và mục thưởng có phản hồi, kèm vị trí trong bộ tiêu chí", async () => {
    getDossierContents.mockResolvedValue(contentsOf([bonus, condition]));
    const { items, sendings } = await getFeedback("khoa-a");

    expect(getDossierContents).toHaveBeenCalledWith("khoa-a");
    expect(items.map(({ place }) => place)).toEqual([
      "Tiêu chí 1 · Nội dung 2 · Điều kiện 2.1", "Điểm thưởng · Mục thưởng 4",
    ]);
    expect(sendings).toEqual(SENDINGS);
  });

  it("chưa có bộ tiêu chí thì không có phản hồi nào", async () => {
    getDossierContents.mockResolvedValue(null);
    expect(await getFeedback("khoa-a")).toEqual({ items: [], sendings: [] });
    expect(await countPendingSupplements("khoa-a")).toBe(0);
  });

  it("số trên menu chỉ đếm mục còn phải bổ sung", async () => {
    getDossierContents.mockResolvedValue(contentsOf([condition, bonus]));
    expect(await countPendingSupplements("khoa-a")).toBe(2);
  });
});
