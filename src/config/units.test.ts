import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { findLogoPath, units } from "./units";

describe("logo đơn vị", () => {
  it.each(units.map((unit) => [unit.name, findLogoPath(unit.id)]))(
    "%s có file logo trong public",
    (_name, logoPath) => {
      expect(logoPath).toMatch(/^\/logos\//);
      expect(existsSync(join(process.cwd(), "public", logoPath ?? ""))).toBe(true);
    },
  );

  it("không có logo khi mã đơn vị không tồn tại", () => {
    expect(findLogoPath("khong-co")).toBeUndefined();
  });
});
