import { describe, expect, it } from "vitest";

import { getEvidenceLabel } from "./evidence-labels";

describe("getEvidenceLabel", () => {
  it("mã có trong danh mục thì trả về tên hiện trên màn hình", () => {
    expect(getEvidenceLabel("summary_report")).toBe("Báo cáo tổng kết");
    expect(getEvidenceLabel("fanpage_link")).toBe("Link bài đăng trên fanpage");
  });

  it("mã ngoài danh mục thì vẫn hiện kèm mã, không để trống", () => {
    for (const code of ["new_evidence", "toString"]) {
      expect(getEvidenceLabel(code)).toBe(`Loại minh chứng chưa có tên (${code})`);
    }
  });
});
