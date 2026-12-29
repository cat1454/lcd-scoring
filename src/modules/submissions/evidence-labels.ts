import type { EvidenceCode } from "./types";

/** Danh mục tạm, chờ bộ mã khi nhập bộ tiêu chí từ Excel (#13). */
const EVIDENCE_LABELS: Record<EvidenceCode, string> = {
  approved_plan: "Kế hoạch đã được Đoàn trường phê duyệt",
  summary_report: "Báo cáo tổng kết",
  fanpage_post: "Link bài đăng trên fanpage",
  completion_summary: "Tổng hợp hình ảnh hoàn thành",
  confirmed_member_list: "Danh sách có xác nhận từ Chi bộ",
};

/** Mã chưa có tên vẫn hiện kèm mã, để LCĐ biết còn thiếu và báo Đoàn trường. */
export function getEvidenceLabel(code: EvidenceCode): string {
  return Object.hasOwn(EVIDENCE_LABELS, code)
    ? EVIDENCE_LABELS[code]
    : `Loại minh chứng chưa có tên (${code})`;
}
