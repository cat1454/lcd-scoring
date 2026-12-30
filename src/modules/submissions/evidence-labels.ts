import { EVIDENCE_TYPES } from "@/modules/criteria";

import type { EvidenceCode } from "./types";

/**
 * Mã chưa có tên vẫn hiện kèm mã, để LCĐ biết còn thiếu và báo Đoàn trường.
 * Chỉ dùng trong Server Component: module criteria kéo theo mã phía máy chủ.
 */
export function getEvidenceLabel(code: EvidenceCode): string {
  return Object.hasOwn(EVIDENCE_TYPES, code) ? EVIDENCE_TYPES[code] : `Loại minh chứng chưa có tên (${code})`;
}
