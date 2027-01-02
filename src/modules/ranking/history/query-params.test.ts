import { describe, expect, it } from "vitest";

import { buildHistoryHref, resolveHistoryQuery } from "./query-params";

const YEARS = ["2026-2027", "2025-2026", "2024-2025"];
const UNIT_IDS = ["lcd-cntt", "lcd-dien"];
const DEFAULT_QUERY = { schoolYear: "2026-2027", tab: "xep-loai", unitId: "lcd-cntt", detailUnitId: null };

describe("resolveHistoryQuery", () => {
  it("không có tham số thì về năm mới nhất, thẻ xếp loại và đơn vị đầu tiên", () => {
    expect(resolveHistoryQuery({}, YEARS, UNIT_IDS)).toEqual(DEFAULT_QUERY);
  });

  it("giữ nguyên các tham số hợp lệ", () => {
    const raw = { nam: "2025-2026", xem: "diem", "don-vi": "lcd-dien", "chi-tiet": "lcd-cntt" };
    expect(resolveHistoryQuery(raw, YEARS, UNIT_IDS)).toEqual({
      schoolYear: "2025-2026",
      tab: "diem",
      unitId: "lcd-dien",
      detailUnitId: "lcd-cntt",
    });
  });

  it("giá trị lạ hoặc tham số lặp thì quay về mặc định", () => {
    const unknown = { nam: "1999-2000", xem: "sai", "don-vi": "lcd-khong-co", "chi-tiet": "   " };
    const repeated = { nam: ["2025-2026", "2024-2025"], xem: ["diem", "bo-tieu-chi"], "don-vi": ["lcd-dien"] };
    expect(resolveHistoryQuery(unknown, YEARS, UNIT_IDS)).toEqual(DEFAULT_QUERY);
    expect(resolveHistoryQuery(repeated, YEARS, UNIT_IDS)).toEqual(DEFAULT_QUERY);
  });

  it("chưa có năm học hoặc đơn vị nào thì trả null", () => {
    expect(resolveHistoryQuery({}, [], [])).toEqual({
      schoolYear: null,
      tab: "xep-loai",
      unitId: null,
      detailUnitId: null,
    });
  });
});

describe("buildHistoryHref", () => {
  it("ghép đúng tham số đường dẫn và neo", () => {
    const href = buildHistoryHref({
      schoolYear: "2025-2026",
      tab: "diem",
      unitId: "lcd-dien",
      detailUnitId: "lcd-cntt",
      hash: "chi-tiet-don-vi",
    });
    expect(href).toBe("/doan-truong/lich-su?nam=2025-2026&xem=diem&don-vi=lcd-dien&chi-tiet=lcd-cntt#chi-tiet-don-vi");
  });

  it("bỏ chi-tiet khi không ở thẻ điểm và bỏ tham số rỗng", () => {
    const href = buildHistoryHref({
      schoolYear: "2026-2027",
      tab: "xep-loai",
      unitId: null,
      detailUnitId: "lcd-cntt",
    });
    expect(href).toBe("/doan-truong/lich-su?nam=2026-2027&xem=xep-loai");
    expect(buildHistoryHref({})).toBe("/doan-truong/lich-su");
  });
});
