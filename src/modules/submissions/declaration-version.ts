import type { Activity, Condition, ConditionEntry, EvidenceLink } from "./types";

/**
 * Nội dung một bản kê khai thành một chuỗi, để biết có ai sửa từ lúc mở màn. Bản nháp được sửa tại chỗ nên không có
 * số phiên bản để so. Không gồm điểm tự chấm, vì điểm lưu riêng.
 */
export function getDeclarationVersion({ participationMode, links, activities }: ConditionEntry): string {
  return JSON.stringify([participationMode ?? null, links.map(toLinkRow), activities.map(toActivityRow)]);
}

/** Như trên cho mọi mục, theo mã mục. */
export function getDeclarationVersions(items: Condition[]): Record<string, string> {
  return Object.fromEntries(items.map(({ code, entry }) => [code, getDeclarationVersion(entry)]));
}

/** Hai bản kê khai giống nhau, không kể thứ tự và mã hoạt động. */
export function hasSameContent(a: ConditionEntry, b: ConditionEntry): boolean {
  return getContentKey(a) === getContentKey(b);
}

function getContentKey({ participationMode, links, activities }: ConditionEntry): string {
  const sortRows = (rows: unknown[]) => rows.map((row) => JSON.stringify(row)).sort();
  const contents = activities.map((activity) => toActivityRow({ ...activity, id: "" }));
  return JSON.stringify([participationMode ?? null, sortRows(links.map(toLinkRow)), sortRows(contents)]);
}

const toLinkRow = ({ url, evidenceNames }: EvidenceLink) => [url, evidenceNames];
const toActivityRow = ({ id, name, heldOn, postUrl }: Activity) => [id, name, heldOn, postUrl ?? null];
