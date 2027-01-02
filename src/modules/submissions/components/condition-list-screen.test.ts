import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { createCondition } from "../test-data";

// Vitest không nạp được next-auth và CSDL; màn này chỉ cần biết đã qua bước kiểm tra quyền.
vi.mock("@/modules/auth", () => ({ requirePageUser: async () => ({ unitId: "khoa-a" }) }));
const getDossierContents = vi.fn();
vi.mock("../queries", () => ({ getDossierContents }));

const { ConditionListScreen } = await import("./condition-list-screen");

const CONTENTS = {
  status: "submitted",
  criteria: [{
    code: "TC1", number: 1, title: "Công tác giáo dục",
    sections: [{ code: "TC1.ND2", number: 2, title: "Nội dung mẫu", conditions: [createCondition()] }],
  }],
  period: { schoolYear: "2027-2028", isPublished: false },
};

async function render(contents: unknown) {
  getDossierContents.mockResolvedValue(contents);
  return renderToStaticMarkup(await ConditionListScreen({ criterionCode: Promise.resolve(undefined) }));
}

describe("màn Bộ tiêu chí", () => {
  it("tiêu đề theo năm học của hồ sơ, không ghi số bước vì hồ sơ có thể đã sang bước khác", async () => {
    const html = await render(CONTENTS);
    expect(html).toContain("Bộ tiêu chí năm học 2027–2028");
    expect(html).not.toMatch(/Bước \d/);
  });

  it("chưa chốt bộ tiêu chí thì không ghi năm học", async () => {
    const html = await render(null);
    expect(html).toContain("chưa chốt bộ tiêu chí");
    expect(html).not.toContain("Bộ tiêu chí năm học");
  });
});
