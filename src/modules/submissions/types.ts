/**
 * Dữ liệu các màn LCĐ nhận để hiện danh sách điều kiện và kê khai.
 * Tên theo src/prisma/contract.prisma; chỉ giữ các trường các màn này cần.
 */

import type { EntryStatus } from "./dossier-status";

/** Mã loại minh chứng, lấy từ cấu hình bộ tiêu chí nên không cố định trong code. */
export type EvidenceCode = string;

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
  /** Điểm tự chấm; chưa có là chưa nhập, khác với 0 điểm. */
  selfScore?: number;
}

/** Điều kiện của bộ tiêu chí hoặc mục thưởng; hai loại kê khai và tự chấm giống nhau. */
export interface Condition {
  code: string;
  kind: "condition" | "bonus";
  /** Số hiện trên màn hình, ví dụ "3.1"; mục thưởng là số thứ tự. */
  number: string;
  title: string;
  maxPoints: number;
  /** false: LCĐ chỉ xem, Đoàn trường tự chấm. */
  requiresDeclaration: boolean;
  requiredEvidence: EvidenceCode[];
  /** Chỉ có ở điều kiện chấm theo hình thức tham gia; khi đó không dùng `requiredEvidence`. */
  modes?: Record<string, ParticipationMode>;
  /** false: hoạt động gắn vào đây được tính độc lập, không cảnh báo tính trùng (Q13). */
  countsActivityOnce: boolean;
  /** Khung ngày riêng của điều kiện, dạng yyyy-mm-dd; không có thì theo kỳ. */
  activityStartsOn?: string;
  activityEndsOn?: string;
  /** Ba cột chữ nguyên văn trong file bộ tiêu chí. */
  resultRequirement?: string;
  evidenceRequirement?: string;
  scoringRuleText?: string;
  status: EntryStatus;
  /** Lý do không kê khai, nhập điểm và nộp được nữa; không có là còn làm được. */
  closedReason?: string;
  /** Điểm tự chấm trong lần gửi gần nhất chưa rút; không có là chưa nộp. */
  submittedScore?: number;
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

/** Phần điểm thưởng, nằm ngoài cây tiêu chí. */
export interface BonusGroup {
  items: Condition[];
  /** Trần điểm thưởng chung (Q2). */
  cap: number;
}

/** Khoảng ngày tính hoạt động của kỳ, tính cả hai đầu. */
export interface ActivityPeriod {
  startsOn: string;
  endsOn: string;
}

export interface DossierPeriod extends ActivityPeriod {
  /** Hạn nộp chung của kỳ. */
  submissionDeadline: Date;
}
