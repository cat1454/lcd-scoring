import { describe, expect, it, vi } from "vitest";

// Module criteria kéo theo next-auth, Vitest không nạp được; ở đây chỉ cần danh mục.
vi.mock("@/modules/criteria", () => ({ EVIDENCE_TYPES: { summary_report: "Báo cáo tổng kết" } }));

const { getEvidenceLabel } = await import("./evidence-labels");

describe("getEvidenceLabel", () => {
  it("mã có trong danh mục thì trả về tên hiện trên màn hình", () => {
    expect(getEvidenceLabel("summary_report")).toBe("Báo cáo tổng kết");
  });

  it("mã ngoài danh mục thì vẫn hiện kèm mã, không để trống", () => {
    for (const code of ["new_evidence", "toString"]) {
      expect(getEvidenceLabel(code)).toBe(`Loại minh chứng chưa có tên (${code})`);
    }
  });
});
