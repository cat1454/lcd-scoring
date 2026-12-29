/**
 * Dữ liệu màn LCĐ nhận để hiện danh sách điều kiện.
 * Tên theo src/prisma/contract.prisma; chỉ giữ các trường màn này cần.
 */

/**
 * Mã loại minh chứng và tên hiện trên màn hình.
 * Danh mục tạm, chờ bộ mã khi nhập bộ tiêu chí từ Excel (#13).
 */
export const EVIDENCE_LABELS = {
  approved_plan: "Kế hoạch đã được Đoàn trường phê duyệt",
  summary_report: "Báo cáo tổng kết",
  fanpage_post: "Link bài đăng trên fanpage",
  completion_summary: "Tổng hợp hình ảnh hoàn thành",
  confirmed_member_list: "Danh sách có xác nhận từ Chi bộ",
} as const;

export type EvidenceCode = keyof typeof EVIDENCE_LABELS;

/** Phần của scoringParams.modes mà việc kê khai cần. Mảng rỗng là không cần minh chứng. */
export interface ParticipationMode {
  evidence: EvidenceCode[];
}

/** Link Google Drive tới file hoặc thư mục. */
export interface EvidenceLink {
  /** Các loại minh chứng LCĐ đánh dấu là có trong link này. */
  evidenceNames: EvidenceCode[];
  url: string;
}

export interface Activity {
  id: string;
  name: string;
  /** Ngày tổ chức, dạng yyyy-mm-dd. */
  heldOn: string;
  /** Link bài đăng trên fanpage, không phải link Drive. */
  postUrl?: string;
}

/** Bản kê khai hiện tại của LCĐ cho một điều kiện. */
export interface ConditionEntry {
  /** Khóa trong `modes`; chưa có là LCĐ chưa chọn hình thức. */
  participationMode?: string;
  links: EvidenceLink[];
  activities: Activity[];
}

export interface Condition {
  code: string;
  /** Số hiện trên màn hình, ví dụ "3.1". */
  number: string;
  title: string;
  maxPoints: number;
  /** false: LCĐ chỉ xem, Đoàn trường tự chấm. */
  requiresDeclaration: boolean;
  requiredEvidence: EvidenceCode[];
  /** Chỉ có ở điều kiện chấm theo hình thức tham gia; khi đó không dùng `requiredEvidence`. */
  modes?: Record<string, ParticipationMode>;
  entry: ConditionEntry;
}

export interface CriterionSection {
  code: string;
  number: number;
  title: string;
  conditions: Condition[];
}

export interface Criterion {
  code: string;
  number: number;
  title: string;
  sections: CriterionSection[];
}
