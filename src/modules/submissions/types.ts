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
  /** Lúc bắt đầu bản kê khai chưa gửi; không có là chưa sửa gì từ lần gửi gần nhất. */
  draftedAt?: Date;
  entry: ConditionEntry;
}

/** Một phản hồi của Đoàn trường cho một mục. */
export interface Feedback {
  content: string;
  createdAt: Date;
  /** Có là trả lại để bổ sung; không có là phản hồi chỉ để đọc. */
  supplementDeadline?: Date;
  /** Bản kê khai Đoàn trường đã xem khi phản hồi. */
  reviewedEntry: ConditionEntry;
}

export interface ItemReview {
  /** Từ cũ tới mới, có ít nhất một phản hồi. */
  feedbacks: Feedback[];
  /** Lần gửi gần nhất chưa rút có mục này; không có là chưa nộp. */
  sentAt?: Date;
}

/** Một lần gửi hồ sơ. */
export interface DossierSending {
  round: number;
  submittedAt: Date;
  withdrawnAt?: Date;
}

/** Việc rút của hồ sơ đang có lần gửi chưa rút. */
export interface WithdrawalState {
  /** Lần gửi mới nhất chưa rút. */
  round: number;
  /** Lý do không rút được; không có là rút được. */
  blockedReason?: string;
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
  /** Ví dụ "2026-2027". Màn gửi kèm khi lưu, để màn mở từ năm cũ không ghi vào hồ sơ năm mới. */
  schoolYear: string;
  /** Hạn nộp chung của kỳ. */
  submissionDeadline: Date;
  /** Đã quá hạn nộp chung; mục có hạn riêng thì có thể vẫn còn hạn. */
  isPastDeadline: boolean;
  /** Đoàn trường đã công bố xếp loại; đang mở lại để sửa thì không tính. */
  isPublished: boolean;
}
