export type HistoryTab = "xep-loai" | "diem" | "bo-tieu-chi";

export type RawHistoryQuery = Record<string, string | string[] | undefined>;

interface ResolvedHistoryQuery {
  schoolYear: string | null;
  tab: HistoryTab;
  unitId: string | null;
  detailUnitId: string | null;
}

interface HistoryHrefParams {
  schoolYear?: string | null;
  tab?: HistoryTab;
  unitId?: string | null;
  detailUnitId?: string | null;
  hash?: string;
}

export const HISTORY_BASE_PATH = "/doan-truong/lich-su";

const VALID_TABS = new Set<HistoryTab>(["xep-loai", "diem", "bo-tieu-chi"]);

function pickSingle(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/** Chuẩn hóa tham số đường dẫn; giá trị lạ hoặc lặp lại đều quay về mặc định. */
export function resolveHistoryQuery(
  raw: RawHistoryQuery,
  availableYears: readonly string[],
  availableUnitIds: readonly string[],
): ResolvedHistoryQuery {
  const yearParam = pickSingle(raw.nam);
  const tabParam = pickSingle(raw.xem);
  const unitParam = pickSingle(raw["don-vi"]);
  const detailParam = pickSingle(raw["chi-tiet"]);

  return {
    schoolYear: yearParam !== undefined && availableYears.includes(yearParam)
      ? yearParam
      : (availableYears[0] ?? null),
    tab: tabParam !== undefined && VALID_TABS.has(tabParam as HistoryTab)
      ? (tabParam as HistoryTab)
      : "xep-loai",
    unitId: unitParam !== undefined && availableUnitIds.includes(unitParam)
      ? unitParam
      : (availableUnitIds[0] ?? null),
    detailUnitId: detailParam && detailParam.trim() !== "" ? detailParam : null,
  };
}

export function buildHistoryHref(params: HistoryHrefParams): string {
  const search = new URLSearchParams();
  if (params.schoolYear) search.set("nam", params.schoolYear);
  if (params.tab) search.set("xem", params.tab);
  if (params.unitId) search.set("don-vi", params.unitId);
  if (params.detailUnitId && (params.tab === undefined || params.tab === "diem")) {
    search.set("chi-tiet", params.detailUnitId);
  }
  const query = search.toString();
  const fragment = params.hash ? `#${params.hash}` : "";
  return `${HISTORY_BASE_PATH}${query ? `?${query}` : ""}${fragment}`;
}
