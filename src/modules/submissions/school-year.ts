/** "2026-2027" trong CSDL hiện trên màn là "2026–2027". */
export function formatSchoolYear(schoolYear: string): string {
  return schoolYear.replace("-", "–");
}
