import { beforeEach, describe, expect, it, vi } from "vitest";

import { createCondition } from "./test-data";

const readDossierContents = vi.fn();
vi.mock("@/prisma/db", () => ({ db: {} }));
vi.mock("./dossier-contents", () => ({ readDossierContents }));

const { getDossierOverview } = await import("./queries");

const CONTENTS = {
  status: "not_submitted",
  criteria: [{
    code: "TC1", number: 1, title: "Công tác giáo dục",
    sections: [{ code: "TC1.ND2", number: 2, title: "Nội dung mẫu", conditions: [createCondition()] }],
  }],
  period: { schoolYear: "2027-2028", isPublished: false },
};

describe("getDossierOverview", () => {
  beforeEach(() => {
    readDossierContents.mockReset();
  });

  it("chỉ có năm học đang mở, bước suy ra từ tiến độ kê khai", async () => {
    readDossierContents.mockResolvedValue(CONTENTS);
    expect(await getDossierOverview("khoa-a")).toEqual({ years: ["2027–2028"], currentStep: 2 });
  });

  it("bước đổi theo trạng thái hồ sơ", async () => {
    readDossierContents.mockResolvedValue({ ...CONTENTS, status: "submitted" });
    expect((await getDossierOverview("khoa-a")).currentStep).toBe(4);
  });

  it("đã công bố thì cả 5 bước đã xong", async () => {
    readDossierContents.mockResolvedValue({ ...CONTENTS, period: { ...CONTENTS.period, isPublished: true } });
    expect((await getDossierOverview("khoa-a")).currentStep).toBe(6);
  });

  it("chưa chốt bộ tiêu chí thì chưa có năm học nào, đang ở bước 1", async () => {
    readDossierContents.mockResolvedValue(null);
    expect(await getDossierOverview("khoa-a")).toEqual({ years: [], currentStep: 1 });
  });
});
